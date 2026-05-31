# Updating YouTube Cookies

This app reads YouTube cookies from the VPS at:

```text
/root/youtube-cookies.txt
```

The local exported cookie file is expected at the repo root:

```text
www.youtube.com_cookies.txt
```

That file must be in Netscape cookie format. The first line should be:

```text
# Netscape HTTP Cookie File
```

## Upload The Cookie File

From the repo root on the local machine:

```bash
scp www.youtube.com_cookies.txt root@129.121.85.240:/root/youtube-cookies.txt
```

Passwordless SSH has been configured for `root@129.121.85.240` using the local SSH key, so this should not require a password from this machine.

## Verify The Upload

```bash
ssh root@129.121.85.240 'ls -lh /root/youtube-cookies.txt && head -1 /root/youtube-cookies.txt'
```

Expected output includes:

```text
# Netscape HTTP Cookie File
```

## Test yt-dlp Directly On The VPS

```bash
ssh root@129.121.85.240 '
cd /var/www/veerytdownload &&
/root/.local/bin/yt-dlp -F "https://www.youtube.com/watch?v=VO4rzw_-mvg" \
  --cookies /root/youtube-cookies.txt \
  --js-runtimes node \
  --extractor-args "youtube:player-client=default,mweb" \
  --extractor-args "youtubepot-bgutilhttp:base_url=http://127.0.0.1:4416"
'
```

If formats are listed, the cookies are working.

## Test Through The App

```bash
curl -s "https://veerytdownload.vercel.app/api/validate?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DVO4rzw_-mvg"
```

Expected success:

```json
{"ok":true}
```

## Restarting

Replacing `/root/youtube-cookies.txt` does not require restarting the VPS or PM2 app. `yt-dlp` reads the cookie file on each request.

Only restart the app if code or environment variables changed:

```bash
ssh root@129.121.85.240 'pm2 restart veerytdownload --update-env'
```

