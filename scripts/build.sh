#!/usr/bin/env bash
# Refaz img/ e video/ a partir de fonte/framer (o que foi baixado do site no Framer).
set -euo pipefail
cd "$(dirname "$0")/.."
F=fonte/framer
FF=${FFMPEG:-/home/lukas/videos/nexio-launch/node_modules/ffmpeg-static/ffmpeg}
foto() { # origem destino largura
  magick "$F/$1" -resize "$3x>" -quality 80 "img/$2.webp"
  magick "$F/$1" -resize "480x>" -quality 76 "img/$2-480.webp"
}
logo() { magick "$F/$1" -trim -resize "320x120>" -quality 90 "img/cli-$2.webp"; }

foto 36.jpg andre 900;  foto 35.jpg jr 900
foto 09.png mago 700;   foto 47.jpeg panda 700; foto 45.png christiane 700
foto 01.png yaly 700;   foto 26.png ph 700
foto 33.jpeg port-priscila 900; foto 07.webp port-zk 900; foto 12.jpg port-pegavareta 900
foto 37.jpg port-veraotamandare 900; foto 43.jpeg port-saojoao 900
magick "$F/hero-poster.jpg" -resize "1600x>" -quality 72 img/hero.webp
magick "$F/22.png" -trim img/logo.png
magick "$F/22.png" -trim -resize 360x img/logo-360.webp
magick "$F/44.png" -resize 180x180 img/icone.png

logo 42.png hits; logo 29.png globo; logo 40.png zezo; logo 27.png classichall; logo 17.png novabrasil
logo 30.png tvjornal; logo 05.png recife975; logo 46.png evenyx; logo 39.png topgospel; logo 28.png tvasabranca
logo 48.png aloha; logo 38.png alx; logo 15.png jpfm; logo 19.png sbt; logo 31.png maranata
logo 14.png clube; logo 13.png esproducoes; logo 11.png conexaok; logo 08.png dlp; logo 23.png playhits
logo 34.png guararapes; logo 32.png bg

"$FF" -v error -y -i "$F/hero.mp4" -an -vf "scale=1280:-2" -c:v libx264 -crf 29 -preset slow -movflags +faststart video/hero.mp4
"$FF" -v error -y -i "$F/port-H4k8G8Km1nSM0Fxp7Lqz9zHS9g.mp4" -vf "scale=432:-2" -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k -movflags +faststart video/galo-abertura.mp4
"$FF" -v error -y -i "$F/port-csUVngOr8xvBtRLjNhPvX1Ec0ck.mp4" -vf "scale=432:-2" -c:v libx264 -crf 33 -preset slow -c:a aac -b:a 96k -movflags +faststart video/galo-camarote.mp4
"$FF" -v error -y -ss 3 -i video/galo-abertura.mp4 -frames:v 1 -q:v 4 img/galo-abertura.webp
"$FF" -v error -y -ss 3 -i video/galo-camarote.mp4 -frames:v 1 -q:v 4 img/galo-camarote.webp
echo pronto
