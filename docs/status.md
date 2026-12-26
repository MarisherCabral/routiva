# Routiva Development Status

**Last Updated:** December 27, 2026  
**Pilot Location:** Angeles City, Philippines

## 1. Built Features

The following features have been implemented:

- **Branding and UI:** Custom Routiva branding, logo loader, redesigned pages, shared page headers, and light/dark themes.
- **Interactive Homepage:** 3D city visualization and responsive homepage.
- **Authentication and Accounts:** User accounts, roles, and account deletion.
- **Route Finder:** Jeepney and tricycle route discovery, including journeys with up to one transfer.
- **Fare Calculator:** Fare estimation and posted tricycle fare matrix.
- **Interactive Map:** 2D and 3D map views, OpenStreetMap route lines, and nearby terminals.
- **Community Reports:** Report submission, community confirmations, moderation, contribution points, and badges.
- **Route Management:** Route editor and administrative audit log.
- **Saved Trips:** Saved journeys and trip information.
- **Offline Support:** Installable offline application and queued community reports.
- **AI Assistant:** Popup commuter assistant with a basic free mode that works without an API key.
- **UI Improvements:** Jeepney-colored stop lines, Explore tabs, and an expanded About page.

## 2. Not Yet Implemented

The following features remain planned:

- Community report photo uploads.
- Push notifications.
- Community leaderboards.
- User and role management screens (currently managed through `npm run grant`).
- Fare editing screens.
- Email verification and password recovery.
- Community report markers on the map.
- Accessibility settings panel and formal WCAG audit.
- Socket.IO real-time communication.
- shadcn/ui integration.

## 3. Items Requiring Verification

Some features are implemented but still require real-world validation:

| Feature / Data | Current Status | Notes |
|---|---|---|
| Jeepney routes | Unverified | Based on one blog and an old traffic code. |
| Tricycle zones | Unverified | Requires confirmation against current local information. |
| OpenStreetMap routes and tiles | Not live-tested | Tested with stand-ins only. |
| AI assistant | Simulated testing | Tested using a simulated model, not a live AI service. |
| Jeepney discounted fares | Estimated | No official jeepney fare matrix available yet. |
| Tricycle fare matrix | Discrepancy identified | Posted matrix lists PHP 125 at 6 km, while its stated rate calculates to PHP 110. The application displays the posted figure and identifies the discrepancy. |

**Important:** Unverified route and fare information must not be presented as officially confirmed information.

## 4. Resources Needed from the Project Owner

The following inputs are needed to continue development and improve data accuracy:

1. Ordered landmarks for each jeepney route color, including return trips.
2. A photo or copy of the official jeepney fare matrix.
3. An LLM API key for live AI assistant integration.
4. Hosting account and deployment configuration.
5. Production database account and credentials.
6. Email service account for verification and password recovery.
7. An official project contact email address.

## 5. Confirmed Project Decisions

- **Pilot Location:** Angeles City, Pampanga.
- **Mapping:** OpenStreetMap routes approved by the project owner.
- **Brand Identity:** The supplied Routiva Routemark is the approved logo.
- **Product Direction:** Community-powered mobility and transportation platform.
- **Core Experience:** Responsive web application with 2D/3D mapping and offline support.

## 6. Current Development Priority

The next development phase should prioritize:

1. Validate jeepney routes and tricycle zones using reliable local sources.
2. Obtain the official jeepney fare matrix and resolve fare discrepancies.
3. Test OpenStreetMap using live services.
4. Connect and test the AI assistant with a real LLM API.
5. Complete hosting, production database, and email configuration.
6. Implement the remaining account, moderation, notification, and accessibility features.
7. Perform functional, security, and accessibility testing before public release.

---

*Routiva is under active development. Feature implementation does not automatically mean that transportation data, third-party integrations, or production behavior have been independently verified.*

## Project Status

**Active Development — Angeles City Pilot**

Routiva has implemented its core route discovery, fare estimation, community reporting, interactive mapping, saved trips, offline support, and basic AI assistant features.

Transportation data and external integrations are still undergoing verification.

See [Development Status](docs/status.md) for the complete progress report, outstanding features, and verification requirements.