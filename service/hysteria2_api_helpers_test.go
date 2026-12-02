package service

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"math/big"
	"os"
	"path/filepath"
	"testing"
	"time"

	"gopkg.in/yaml.v3"
	"h-ui/model/bo"
)

func TestSubscriptionHostnameAndPort(t *testing.T) {
	for input, want := range map[string]string{
		"panel.example.com:8443": "panel.example.com",
		"panel.example.com":      "panel.example.com",
		"[2001:db8::1]:8443":     "2001:db8::1",
		"2001:db8::1":            "2001:db8::1",
	} {
		if got := subscriptionHostname(input); got != want {
			t.Errorf("subscriptionHostname(%q) = %q, want %q", input, got, want)
		}
	}
	for input, want := range map[string]string{
		":443":                "443",
		"0.0.0.0:25996":       "25996",
		"[2001:db8::1]:25996": "25996",
	} {
		if got := subscriptionPort(input); got != want {
			t.Errorf("subscriptionPort(%q) = %q, want %q", input, got, want)
		}
	}
}

func TestHysteria2ServerNameUsesCertificateDNSName(t *testing.T) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	template := &x509.Certificate{
		SerialNumber: big.NewInt(1),
		Subject:      pkix.Name{CommonName: "ignored.example.com"},
		DNSNames:     []string{"hy2.example.com"},
		NotBefore:    time.Now().Add(-time.Hour),
		NotAfter:     time.Now().Add(time.Hour),
	}
	der, err := x509.CreateCertificate(rand.Reader, template, template, &key.PublicKey, key)
	if err != nil {
		t.Fatal(err)
	}
	certPath := filepath.Join(t.TempDir(), "fullchain.pem")
	if err := os.WriteFile(certPath, pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der}), 0o600); err != nil {
		t.Fatal(err)
	}

	var config bo.Hysteria2ServerConfig
	if err := yaml.Unmarshal([]byte("listen: \":443\"\ntls:\n  cert: "+certPath+"\n  key: unused\n"), &config); err != nil {
		t.Fatal(err)
	}
	if got := hysteria2ServerName(config, "203.0.113.10:8443"); got != "hy2.example.com" {
		t.Fatalf("hysteria2ServerName = %q, want certificate DNS name", got)
	}
}
