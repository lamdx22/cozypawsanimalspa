#!/bin/sh
# Chạy một script Blender nền: sh art/blender/run.sh env_tools.py preview
cd "$(dirname "$0")/../.."
s=$1; shift
"/c/Program Files/Blender Foundation/Blender 5.1/blender.exe" --background --factory-startup --python "art/blender/$s" -- "$@" 2>&1 | grep -v "^Fra:\|^$\|INFO\|Blender quit\|^Blender 5"
