# Status (25 Dec 2026)

Phase 1 built: brand assets and logo loader, design system, light and dark themes, responsive homepage,
3D hero with static fallback, database schema (all models), sessions and roles, location search, sample data.

Phase 2 started: Angeles City pilot with 11 jeepney routes, 5 tricycle zones, fare tariffs, route finder (up to one transfer),
fare calculator and Explore page. All routes and zones are UNVERIFIED. Operating hours are not loaded (unsupported by the source).
The source says Gray, Green and Yellow enter Pampang Market only at dawn, so that stop is not routed for them.
To confirm locally: route paths and direction, landmark order, tricycle zones, discount rounding.

Not built: maps, terminals, saved routes (Phase 2); reports and admin (3); AI (4);
full 3D map (5); service worker, offline, achievements, push (6); production testing and deployment (7).
Within Phase 1: shadcn/ui and Socket.IO are not used yet; no end-to-end test suite is committed.

Decisions: the supplied Routemark replaces the prompt's location-pin logo idea. Sample places sit at coordinates 0,0.

Needed from the owner: on-the-ground checks of the routes, and map traces or permission to use OpenStreetMap relations.
