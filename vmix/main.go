package main

import (
	"archive/zip"
	"bufio"
	"crypto/sha256"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"strings"
	"time"
)

//go:embed vmix-command.html
var commandPage []byte

const nodeVersion = "v24.22.3"
const nodeHash = "e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f"
const repoURL = "https://codeload.github.com/wayaijun100-netizen/fixtures-in/zip/refs/heads/main"
const baseURL = "http://127.0.0.1:3001"

var client = &http.Client{Timeout: 12 * time.Minute}

func exists(p string) bool { _, e := os.Stat(p); return e == nil }
func download(url, dest, checksum string) error {
	fmt.Println("Downloading:", url)
	r, e := client.Get(url)
	if e != nil {
		return e
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return fmt.Errorf("download HTTP %d", r.StatusCode)
	}
	f, e := os.Create(dest + ".part")
	if e != nil {
		return e
	}
	defer os.Remove(dest + ".part")
	h := sha256.New()
	n, e := io.Copy(io.MultiWriter(f, h), io.LimitReader(r.Body, 1024*1024*1024+1))
	ce := f.Close()
	if e != nil {
		return e
	}
	if ce != nil {
		return ce
	}
	if n > 1024*1024*1024 {
		return errors.New("download exceeded 1 GiB limit")
	}
	if checksum != "" && fmt.Sprintf("%x", h.Sum(nil)) != checksum {
		return errors.New("Node archive checksum mismatch")
	}
	return os.Rename(dest+".part", dest)
}
func unpack(src, dest string) error {
	z, e := zip.OpenReader(src)
	if e != nil {
		return e
	}
	defer z.Close()
	if e = os.MkdirAll(dest, 0755); e != nil {
		return e
	}
	for _, f := range z.File {
		name := strings.ReplaceAll(f.Name, "\\", "/")
		parts := strings.SplitN(name, "/", 2)
		if len(parts) < 2 || parts[1] == "" {
			continue
		}
		rel := filepath.FromSlash(parts[1])
		if !filepath.IsLocal(rel) || strings.Contains(rel, ":") || f.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("unsafe zip path: %s", name)
		}
		p := filepath.Join(dest, rel)
		if f.FileInfo().IsDir() {
			if e = os.MkdirAll(p, 0755); e != nil {
				return e
			}
			continue
		}
		if e = os.MkdirAll(filepath.Dir(p), 0755); e != nil {
			return e
		}
		r, e := f.Open()
		if e != nil {
			return e
		}
		w, e := os.OpenFile(p, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0644)
		if e != nil {
			r.Close()
			return e
		}
		_, e = io.Copy(w, r)
		ce := w.Close()
		r.Close()
		if e != nil {
			return e
		}
		if ce != nil {
			return ce
		}
	}
	return nil
}
func prepareSource(app string) error {
	p := filepath.Join(app, "package.json")
	b, e := os.ReadFile(p)
	if e != nil {
		return e
	}
	var pkg map[string]any
	if e = json.Unmarshal(b, &pkg); e != nil {
		return e
	}
	dev, ok := pkg["devDependencies"].(map[string]any)
	if !ok {
		return errors.New("missing devDependencies")
	}
	dev["esbuild"] = "^0.28.0"
	b, e = json.MarshalIndent(pkg, "", "  ")
	if e != nil {
		return e
	}
	if e = os.WriteFile(p, b, 0644); e != nil {
		return e
	}
	p = filepath.Join(app, "server.ts")
	b, e = os.ReadFile(p)
	if e != nil {
		return e
	}
	s := string(b)
	if strings.Contains(s, "app.listen(PORT, '0.0.0.0'") {
		s = strings.Replace(s, "app.listen(PORT, '0.0.0.0'", "app.listen(PORT, '127.0.0.1'", 1)
	} else if !strings.Contains(s, "app.listen(PORT, '127.0.0.1'") {
		return errors.New("server source changed; cannot safely restrict listener to localhost")
	}
	return os.WriteFile(p, []byte(s), 0644)
}

func verifySource(app string) error {
	for _, name := range []string{"package.json", "server.ts", "src/App.tsx", "src/components/VmixOutputView.tsx", "src/utils/fixtureLogic.ts"} {
		if !exists(filepath.Join(app, filepath.FromSlash(name))) {
			return fmt.Errorf("fixture source missing %s", name)
		}
	}
	return nil
}
func preserveState(oldApp, newApp string) error {
	rel := filepath.Join("data", "fixture-state.json")
	old := filepath.Join(oldApp, rel)
	if !exists(old) {
		return nil
	}
	b, err := os.ReadFile(old)
	if err != nil {
		return err
	}
	if !json.Valid(b) {
		return errors.New("saved fixture state is invalid JSON; back up or repair it before updating")
	}
	dest := filepath.Join(newApp, rel)
	if err = os.MkdirAll(filepath.Dir(dest), 0755); err != nil {
		return err
	}
	return os.WriteFile(dest, b, 0644)
}
func environment(nodeDir, mode string) []string {
	var env []string
	for _, v := range os.Environ() {
		k := strings.ToUpper(strings.SplitN(v, "=", 2)[0])
		if k != "PATH" && k != "NODE_ENV" && k != "PORT" && k != "NODE_OPTIONS" && k != "NPM_CONFIG_PRODUCTION" && k != "NPM_CONFIG_OMIT" {
			env = append(env, v)
		}
	}
	return append(env, "PATH="+nodeDir+string(os.PathListSeparator)+os.Getenv("PATH"), "NODE_ENV="+mode, "PORT=3001")
}
func runNode(nodeDir, app, mode string, args ...string) error {
	cmd := exec.Command(filepath.Join(nodeDir, "node.exe"), args...)
	cmd.Dir = app
	cmd.Env = environment(nodeDir, mode)
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	cmd.Stdin = os.Stdin
	return cmd.Run()
}
func readyApp(app string) bool {
	return exists(filepath.Join(app, ".launcher-ready")) && exists(filepath.Join(app, "dist", "index.html")) && exists(filepath.Join(app, "node_modules", "tsx", "package.json"))
}
func setup(nodeDir, root, app string, update bool) error {
	if !update && readyApp(app) {
		return nil
	}
	stage := filepath.Join(root, "app-staging")
	if err := os.RemoveAll(stage); err != nil {
		return err
	}
	archive := filepath.Join(root, "source.zip")
	if err := download(repoURL, archive, ""); err != nil {
		return err
	}
	defer os.Remove(archive)
	if err := unpack(archive, stage); err != nil {
		return err
	}
	if err := verifySource(stage); err != nil {
		return err
	}
	if err := prepareSource(stage); err != nil {
		return err
	}
	npm := filepath.Join(nodeDir, "node_modules", "npm", "bin", "npm-cli.js")
	fmt.Println("Installing dependencies (esbuild 0.28 compatibility fix)...")
	if err := runNode(nodeDir, stage, "development", npm, "install", "--include=dev", "--no-audit", "--no-fund"); err != nil {
		return fmt.Errorf("npm install failed: %w", err)
	}
	fmt.Println("Building original fixture graphics...")
	if err := runNode(nodeDir, stage, "production", filepath.Join(stage, "node_modules", "vite", "bin", "vite.js"), "build", "--target", "chrome115"); err != nil {
		return fmt.Errorf("Vite build failed: %w", err)
	}
	if !exists(filepath.Join(stage, "dist", "index.html")) {
		return errors.New("missing dist/index.html")
	}
	if err := preserveState(app, stage); err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(stage, ".launcher-ready"), []byte("1"), 0644); err != nil {
		return err
	}
	backup := ""
	if exists(app) {
		backup = app + "-backup-" + time.Now().Format("20060102-150405.000")
		if err := os.Rename(app, backup); err != nil {
			return err
		}
	}
	if err := os.Rename(stage, app); err != nil {
		if backup != "" {
			if re := os.Rename(backup, app); re != nil {
				return fmt.Errorf("update failed: %v; restore backup %s manually: %v", err, backup, re)
			}
		}
		return err
	}
	if backup != "" {
		fmt.Println("Previous build and fixtures backed up to:", backup)
	}
	return nil
}
func hasNode(dir string) bool {
	return exists(filepath.Join(dir, ".ready")) && exists(filepath.Join(dir, "node.exe")) && exists(filepath.Join(dir, "node_modules", "npm", "bin", "npm-cli.js"))
}
func installNode(root, local string) (string, error) {
	// Read-only reuse of the existing FX engine's portable runtime.
	shared := filepath.Join(local, "KabaddiVmixLauncher-v1", "node")
	if hasNode(shared) {
		fmt.Println("Reusing existing portable Node.js")
		return shared, nil
	}
	dir := filepath.Join(root, "node")
	if hasNode(dir) {
		return dir, nil
	}
	a := filepath.Join(root, "node.zip")
	if err := download("https://nodejs.org/dist/"+nodeVersion+"/node-"+nodeVersion+"-win-x64.zip", a, nodeHash); err != nil {
		return "", err
	}
	if err := os.RemoveAll(dir); err != nil {
		return "", err
	}
	if err := unpack(a, dir); err != nil {
		return "", err
	}
	if !exists(filepath.Join(dir, "node_modules", "npm", "bin", "npm-cli.js")) || !exists(filepath.Join(dir, "node.exe")) {
		return "", errors.New("incomplete portable Node archive")
	}
	if err := os.WriteFile(filepath.Join(dir, ".ready"), []byte(nodeVersion), 0644); err != nil {
		return "", err
	}
	os.Remove(a)
	return dir, nil
}
func fixtureReady(hc *http.Client, url string) bool {
	r, err := hc.Get(url + "/api/state")
	if err != nil {
		return false
	}
	defer r.Body.Close()
	var v struct {
		State struct {
			BoardMode string            `json:"boardMode"`
			Matches   []json.RawMessage `json:"matches"`
		} `json:"state"`
	}
	return r.StatusCode == 200 && json.NewDecoder(io.LimitReader(r.Body, 2*1024*1024)).Decode(&v) == nil && (v.State.BoardMode == "fixture-list" || v.State.BoardMode == "knockout-bracket") && v.State.Matches != nil
}
func launch() error {
	local := os.Getenv("LOCALAPPDATA")
	if local == "" {
		return errors.New("LOCALAPPDATA is not set")
	}
	root := filepath.Join(local, "KabaddiFixturesLauncher-v1")
	if err := os.MkdirAll(root, 0755); err != nil {
		return err
	}
	fmt.Println("Application data:", root)
	// Hold an independent setup lock socket until exit, including while building.
	lock, err := net.Listen("tcp", "127.0.0.1:3101")
	if err != nil {
		return errors.New("fixture launcher already running or setup lock port 3101 is occupied")
	}
	defer lock.Close()
	l, err := net.Listen("tcp", "127.0.0.1:3001")
	if err != nil {
		return errors.New("port 3001 is already in use; close the other fixture engine")
	}
	l.Close()
	nodeDir, err := installNode(root, local)
	if err != nil {
		return err
	}
	app := filepath.Join(root, "app")
	update := len(os.Args) == 2 && os.Args[1] == "--update"
	if err := setup(nodeDir, root, app, update); err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(app, "dist", "vmix-command.html"), commandPage, 0644); err != nil {
		return err
	}
	fmt.Println("Starting fixture server on localhost:3001...")
	cmd := exec.Command(filepath.Join(nodeDir, "node.exe"), "--import", "tsx", "server.ts")
	cmd.Dir = app
	cmd.Env = environment(nodeDir, "production")
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	if err := cmd.Start(); err != nil {
		return err
	}
	done := make(chan error, 1)
	go func() { done <- cmd.Wait() }()
	defer cmd.Process.Kill()
	interrupts := make(chan os.Signal, 1)
	signal.Notify(interrupts, os.Interrupt)
	defer signal.Stop(interrupts)
	hc := &http.Client{Timeout: 2 * time.Second}
	deadline := time.NewTimer(60 * time.Second)
	defer deadline.Stop()
	tick := time.NewTicker(500 * time.Millisecond)
	defer tick.Stop()
	for {
		select {
		case err := <-done:
			return fmt.Errorf("fixture server exited: %v", err)
		case <-interrupts:
			return nil
		case <-deadline.C:
			return errors.New("fixture server did not respond within 60 seconds")
		case <-tick.C:
			if fixtureReady(hc, baseURL) {
				fmt.Println("\nREADY FOR VMIX\nFixture Studio: " + baseURL + "/\nBroadcast output: " + baseURL + "/vmix\nOptional control input: " + baseURL + "/vmix-command.html\nSaved visibility is retained. Hide in Studio before taking output live.\nKeep this window open. Press Ctrl+C to stop.")
				if e := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", baseURL+"/").Start(); e != nil {
					fmt.Println("Open Studio URL manually in your browser.")
				}
				select {
				case e := <-done:
					if e != nil {
						return fmt.Errorf("fixture server exited: %w", e)
					}
					return nil
				case <-interrupts:
					return nil
				}
			}
		}
	}
}
func main() {
	fmt.Println("KABADDI FIXTURES ENGINE | Windows x64 | vMix launcher V1")
	if err := launch(); err != nil {
		fmt.Println("\nERROR:", err, "\nPress Enter to close. Copy the error for support.")
		bufio.NewReader(os.Stdin).ReadString('\n')
		os.Exit(1)
	}
}
