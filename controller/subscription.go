package controller

import (
	"github.com/gin-gonic/gin"

	"h-ui/model/constant"
)

// A subscription URL serves different formats to different clients. User
// specific content must not be stored by a browser or CDN, and Vary keeps a
// shared cache from handing Loon the YAML response generated for FlClash (or
// the reverse).
func setSubscriptionHeaders(c *gin.Context, clientType string) {
	c.Header("Cache-Control", "private, no-store, max-age=0")
	c.Header("Pragma", "no-cache")
	c.Header("Vary", "User-Agent")
	c.Header("profile-update-interval", "12")

	if clientType == constant.Clash || clientType == constant.Shadowrocket {
		c.Header("content-disposition", "attachment; filename=hui.yaml")
	}
}

func writeSubscription(c *gin.Context, clientType string, content string) {
	contentType := "text/plain; charset=utf-8"
	if clientType == constant.Clash || clientType == constant.Shadowrocket {
		contentType = "application/yaml; charset=utf-8"
	}
	c.Data(200, contentType, []byte(content))
}
