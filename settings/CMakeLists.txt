cmake_minimum_required(VERSION 3.20)
project(plasmyr-settings LANGUAGES CXX)

set(QT_MAJOR_VERSION 6)
set(KF_MIN_VERSION 6.0)
find_package(ECM ${KF_MIN_VERSION} REQUIRED NO_MODULE)
set(CMAKE_MODULE_PATH ${ECM_MODULE_PATH})

include(KDEInstallDirs)
include(KDECMakeSettings)
include(KDECompilerSettings NO_POLICY_SCOPE)

set(CMAKE_AUTOMOC ON)

find_package(Qt6 REQUIRED COMPONENTS Core Gui Widgets Qml Quick QuickControls2 DBus Xml)
find_package(KF6 ${KF_MIN_VERSION} REQUIRED COMPONENTS Config CoreAddons I18n)

set(PLASMYR_VERSION "0.0.0" CACHE STRING "Version shown in the About page")

qt_policy(SET QTP0001 NEW)

add_executable(plasmyr main.cpp)
target_compile_definitions(plasmyr PRIVATE PLASMYR_VERSION="${PLASMYR_VERSION}")
qt_add_qml_module(plasmyr
    URI org.plasmyr.settings
    VERSION 1.0
    SOURCES backend.cpp backend.h
    QML_FILES
        qml/Main.qml
        qml/SchemaPage.qml
        qml/EntryRow.qml
        qml/ClassListEditor.qml
        qml/OverviewPage.qml
        qml/ShortcutsPage.qml
        qml/SupportPage.qml
    RESOURCES
        qml/buymeacoffee-qr.png
)

target_link_libraries(plasmyr PRIVATE
    Qt6::Core Qt6::Gui Qt6::Widgets Qt6::Qml Qt6::Quick Qt6::QuickControls2 Qt6::DBus Qt6::Xml
    KF6::ConfigCore KF6::ConfigGui KF6::CoreAddons KF6::I18n KF6::I18nQml
)

install(TARGETS plasmyr ${KDE_INSTALL_TARGETS_DEFAULT_ARGS})

# The Configure button of the KWin Scripts page; metadata.json points to it.
find_package(KF6 ${KF_MIN_VERSION} REQUIRED COMPONENTS KCMUtils)
kcoreaddons_add_plugin(kcm_plasmyr SOURCES kcm/plasmyrkcm.cpp INSTALL_NAMESPACE "kwin/effects/configs")
target_compile_definitions(kcm_plasmyr PRIVATE PLASMYR_BINARY="${KDE_INSTALL_FULL_BINDIR}/plasmyr" TRANSLATION_DOMAIN="plasmyr-settings")
target_link_libraries(kcm_plasmyr PRIVATE Qt6::Widgets KF6::KCMUtils KF6::I18n KF6::CoreAddons)
install(FILES org.plasmyr.settings.desktop DESTINATION ${KDE_INSTALL_APPDIR})
install(FILES ../res/appicon/plasmyr.svg DESTINATION ${KDE_INSTALL_ICONDIR}/hicolor/scalable/apps)
ki18n_install(po)

if(BUILD_TESTING)
    find_package(Qt6 REQUIRED COMPONENTS Test)
    include(ECMAddTests)
    add_library(plasmyrbackend STATIC backend.cpp backend.h)
    target_link_libraries(plasmyrbackend PUBLIC Qt6::Core Qt6::DBus Qt6::Gui Qt6::Qml Qt6::Xml KF6::ConfigCore KF6::ConfigGui KF6::I18n)
    ecm_add_test(autotests/backendtest.cpp
        TEST_NAME backendtest
        LINK_LIBRARIES plasmyrbackend Qt6::Test)
    target_include_directories(backendtest PRIVATE ${CMAKE_CURRENT_SOURCE_DIR})
endif()
