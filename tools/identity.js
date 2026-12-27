import {identity,wing,star} from '../brand.js'
import fs from 'node:fs'
const stamp='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 86 86"><rect width="86" height="86" rx="20" fill="#102e48"/><g transform="translate(5 15)"><path fill="#71f6dc" d="'+wing+'"/><path fill="white" d="'+star+'"/></g></svg>'
const icon='<link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(stamp)+'">'
const header='<div id="brand">'+identity()+'</div>'
fs.writeFileSync('assets/Alien-Air.svg',identity()+'\n')
fs.writeFileSync('assets/Alien-Air-ink.svg',identity('dark')+'\n')
fs.writeFileSync('index.html',fs.readFileSync('index.html','utf8')
 .replace(/<head>(?:<link rel="icon"[^>]*>)?/,'<head>'+icon)
 .replace(/<div id="brand">.*?<\/div>/,header))
