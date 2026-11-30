# SPDX-FileCopyrightText: 2026 Plasmyr contributors
# SPDX-License-Identifier: MIT
#
# Plasmyr's companion KWin effect: clips a tiled window that refuses to shrink
# to the tile Plasmyr gave it, like Hyprland does.

cmake_minimum_required(VERSION 3.20)
project(plasmyrclip LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(QT_MAJOR_VERSION 6)
find_package(ECM REQUIRED NO_MODULE)
list(APPEND CMAKE_MODULE_PATH ${ECM_MODULE_PATH})
include(KDEInstallDirs)
include(KDECMakeSettings)
set(CMAKE_LIBRARY_OUTPUT_DIRECTORY ${CMAKE_BINARY_DIR}/bin)

find_package(Qt6 REQUIRED COMPONENTS Core DBus Gui Quick Widgets)
find_package(KF6 REQUIRED COMPONENTS CoreAddons Config WindowSystem)
find_package(KWin REQUIRED)

kcoreaddons_add_plugin(plasmyrclip
    SOURCES main.cpp
    INSTALL_NAMESPACE "kwin/effects/plugins")
target_link_libraries(plasmyrclip PRIVATE KWin::kwin Qt6::DBus KF6::CoreAddons)

target_compile_definitions(plasmyrclip PRIVATE PLASMYR_KWIN_VERSION="${KWin_VERSION}")
