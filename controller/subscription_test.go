package controller

import (
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"h-ui/model/constant"
)

func TestSubscriptionHeadersPreventCrossClientCacheReuse(t *testing.T) {
	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(recorder)

	setSubscriptionHeaders(context, constant.Clash)
	writeSubscription(context, constant.Clash, "proxies: []\n")

	header := recorder.Header()
	if got := header.Get("Cache-Control"); got != "private, no-store, max-age=0" {
		t.Fatalf("Cache-Control = %q", got)
	}
	if got := header.Get("Vary"); got != "User-Agent" {
		t.Fatalf("Vary = %q", got)
	}
	if got := header.Get("Content-Disposition"); got != "attachment; filename=hui.yaml" {
		t.Fatalf("Content-Disposition = %q", got)
	}
	if got := header.Get("Content-Type"); got != "application/yaml; charset=utf-8" {
		t.Fatalf("Content-Type = %q", got)
	}
}

func TestLoonSubscriptionHasNoAttachmentHeader(t *testing.T) {
	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	context, _ := gin.CreateTestContext(recorder)

	setSubscriptionHeaders(context, constant.Loon)
	writeSubscription(context, constant.Loon, "[Proxy]\n")

	if got := recorder.Header().Get("Content-Disposition"); got != "" {
		t.Fatalf("Loon must not receive an attachment header, got %q", got)
	}
	if got := recorder.Header().Get("Content-Type"); got != "text/plain; charset=utf-8" {
		t.Fatalf("Content-Type = %q", got)
	}
}
