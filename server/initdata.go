package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"
)

// TgUser is the part of WebAppUser we care about.
type TgUser struct {
	ID        int64  `json:"id"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name,omitempty"`
	Username  string `json:"username,omitempty"`
	PhotoURL  string `json:"photo_url,omitempty"`
	Lang      string `json:"language_code,omitempty"`
}

// InitData is a validated Telegram Mini App launch payload.
type InitData struct {
	User       TgUser
	StartParam string
	AuthDate   time.Time
}

var (
	ErrNoHash   = errors.New("initData: hash missing")
	ErrBadHash  = errors.New("initData: bad hash")
	ErrExpired  = errors.New("initData: expired")
	ErrNoUser   = errors.New("initData: user missing")
	ErrBadInput = errors.New("initData: malformed")
)

// secretKey = HMAC_SHA256(key="WebAppData", msg=botToken), as documented in
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
func secretKey(botToken string) []byte {
	m := hmac.New(sha256.New, []byte("WebAppData"))
	m.Write([]byte(botToken))
	return m.Sum(nil)
}

// dataCheckString joins all fields except "hash", sorted by key, as key=value lines.
func dataCheckString(v url.Values) string {
	keys := make([]string, 0, len(v))
	for k := range v {
		if k != "hash" {
			keys = append(keys, k)
		}
	}
	sort.Strings(keys)
	parts := make([]string, 0, len(keys))
	for _, k := range keys {
		parts = append(parts, k+"="+v.Get(k))
	}
	return strings.Join(parts, "\n")
}

// Sign returns the hash Telegram would put into initData (used by tests and tooling).
func Sign(v url.Values, botToken string) string {
	m := hmac.New(sha256.New, secretKey(botToken))
	m.Write([]byte(dataCheckString(v)))
	return hex.EncodeToString(m.Sum(nil))
}

// ValidateInitData checks the signature and freshness of a raw initData query string.
func ValidateInitData(raw, botToken string, maxAge time.Duration, now time.Time) (InitData, error) {
	var out InitData
	v, err := url.ParseQuery(raw)
	if err != nil {
		return out, ErrBadInput
	}
	got := v.Get("hash")
	if got == "" {
		return out, ErrNoHash
	}
	want := Sign(v, botToken)
	if !hmac.Equal([]byte(strings.ToLower(got)), []byte(want)) {
		return out, ErrBadHash
	}
	ts, err := strconv.ParseInt(v.Get("auth_date"), 10, 64)
	if err != nil {
		return out, ErrBadInput
	}
	out.AuthDate = time.Unix(ts, 0)
	if maxAge > 0 && now.Sub(out.AuthDate) > maxAge {
		return out, ErrExpired
	}
	if v.Get("user") == "" {
		return out, ErrNoUser
	}
	if err := json.Unmarshal([]byte(v.Get("user")), &out.User); err != nil || out.User.ID == 0 {
		return out, ErrNoUser
	}
	out.StartParam = v.Get("start_param")
	return out, nil
}
