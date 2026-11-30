# Visual and data credits

This project is an unofficial fan-made phone simulator and is not affiliated with Apple, LINE, or LY Corporation.

## iOS app icon artwork

The iOS 26-style system app icon images are loaded from the public artwork catalog maintained by [SysAdminDoc/iOSIconPack](https://github.com/SysAdminDoc/iOSIconPack). Its `icon_provenance.json` records Apple iTunes Search/Lookup as the source of the underlying stock-app artwork and explicitly notes that provenance URLs are not a license grant; Apple retains the rights to its app icons and trademarks. The project links to those images rather than claiming ownership of them.

## LINE app icon

The LINE app icon image is served from Apple's App Store image CDN. LINE and related logos/icons remain the property of LY Corporation. See the [official LINE icon guidelines](https://www.line.me/en/logo); the app icon is used as supplied.

## Location and weather

- Device location is requested through the browser's Geolocation permission. The simulator displays only a locality/city name and does not write coordinates to the game save.
- Coordinates are sent to [OpenStreetMap Nominatim](https://nominatim.org/) for reverse geocoding and to [Open-Meteo](https://open-meteo.com/) for local weather. These services are credited in the weather widget.
- Open-Meteo weather data are provided under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- OpenStreetMap data attribution: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
