#!/bin/bash
# Copy static assets to dist/renderer

mkdir -p dist/renderer/styles
mkdir -p dist/renderer/fonts
mkdir -p dist/renderer/icons

cp src/renderer/index.html dist/renderer/index.html
cp src/renderer/shared/styles/app.css dist/renderer/styles/app.css
cp icons/web/icon-192.png dist/renderer/icons/app-logo.png
