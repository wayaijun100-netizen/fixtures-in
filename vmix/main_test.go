package main

import (
	"archive/zip"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPrepare(t *testing.T) {
	d := t.TempDir()
	os.WriteFile(filepath.Join(d, "package.json"), []byte(`{"devDependencies":{"esbuild":"^0.25.0"},"dependencies":{"vite":"^8.3.0"}}`), 0644)
	os.WriteFile(filepath.Join(d, "server.ts"), []byte(`app.listen(PORT, '0.0.0.0', () => {});`), 0644)
	for i := 0; i < 2; i++ {
		if e := prepareSource(d); e != nil {
			t.Fatal(e)
		}
	}
	b, _ := os.ReadFile(filepath.Join(d, "package.json"))
	var p map[string]map[string]string
	json.Unmarshal(b, &p)
	if p["devDependencies"]["esbuild"] != "^0.28.0" || p["dependencies"]["vite"] != "^8.3.0" {
		t.Fatal(string(b))
	}
	b, _ = os.ReadFile(filepath.Join(d, "server.ts"))
	if !strings.Contains(string(b), "'127.0.0.1'") {
		t.Fatal(string(b))
	}
}
func TestPreserve(t *testing.T) {
	old, new := t.TempDir(), t.TempDir()
	os.Mkdir(filepath.Join(old, "data"), 0755)
	b := []byte(`{"matches":[{"teamA":"My team"}]}`)
	os.WriteFile(filepath.Join(old, "data", "fixture-state.json"), b, 0644)
	if e := preserveState(old, new); e != nil {
		t.Fatal(e)
	}
	got, e := os.ReadFile(filepath.Join(new, "data", "fixture-state.json"))
	if e != nil || string(got) != string(b) {
		t.Fatal(e, string(got))
	}
}
func TestReady(t *testing.T) {
	for _, item := range []struct {
		body string
		want bool
	}{{`{"state":{"boardMode":"fixture-list","matches":[]}}`, true}, {`{"ok":true}`, false}} {
		s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path != "/api/state" {
				t.Error(r.URL.Path)
			}
			w.Write([]byte(item.body))
		}))
		if fixtureReady(s.Client(), s.URL) != item.want {
			t.Fatal(item)
		}
		s.Close()
	}
}
func TestUnpack(t *testing.T) {
	for _, bad := range []bool{false, true} {
		d := t.TempDir()
		p := filepath.Join(d, "a.zip")
		f, _ := os.Create(p)
		z := zip.NewWriter(f)
		n := "root/src/a.txt"
		if bad {
			n = "root/../escape.txt"
		}
		w, _ := z.Create(n)
		w.Write([]byte("test"))
		z.Close()
		f.Close()
		e := unpack(p, filepath.Join(d, "out"))
		if bad && e == nil {
			t.Fatal("unsafe zip path accepted")
		}
		if !bad && e != nil {
			t.Fatal(e)
		}
	}
}
func TestPort(t *testing.T) {
	for _, v := range environment("test", "production") {
		if v == "PORT=3001" {
			return
		}
	}
	t.Fatal("port missing")
}
