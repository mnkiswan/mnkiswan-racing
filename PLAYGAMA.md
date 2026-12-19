# MNKISWAN Racing on Playgama

Run npm ci and npm run build, then serve dist over HTTP. Package the contents of dist with index.html at the root. The main branch keeps the standalone PeerJS edition.

Bridge initializes before loading Three.js. The public token in public/playgama-bridge-config.json identifies the game for Bridge SaaS. Never put private credentials in this file.

Use two independent browser profiles. Invite a partner, pick a driver, mode and track, and enter the eight-character code in the second profile. Test both modes, the chat melodies, rematch, and leaving a room. On hosts without multiplayer the CPU option remains available.

The hearts_collected board adds the local player's heart pickups once on completing a race. Period filters use the same board. Check the leaderboard on Playgama or the QA tool. Sound cues follow the effects slider and host mute.

## Love & Rewards 1.2.0

Run node --test tests/*.test.js before building. Daily gifts and missions use UTC days. The Date book balance is distinct from the competitive score. The seven-day chain restarts after day seven or a missed day. Finishing two races unlocks Moonlight Lagoon for hosting. Guests can join a host on that track at any level.

Use Playgama QA to simulate the rewarded placements daily_gift, double_hearts, mint_trail and dance. A closed or failed ad must grant nothing. Check the game returns to normal after a skipped interstitial. Automatic ads only run between CPU races and are skipped after doubling. Use test ads only while testing.

The store only displays permanent products returned by the platform catalog with a price and currency. Product IDs are forever_pass (removes automatic interstitials) and wedding_pack (matching gold set and dance). Register these as nonconsumable items and set prices in the applicable provider console before testing with its sandbox. The game does not set any real prices. No payment credentials belong in this repository.

## Returning partners in 1.3

Both players must use 1.3 or later for their first successful code-based start. Each player stores one random pair identifier, the region, their own driver, mode, track and laps via Bridge storage. The room code expires and is never used for reconnection. The menu action Race together again uses a new two-seat match filtered by the saved identifier. Either player can arrive first. Waiting can be canceled. The first arrival hosts. A new code-based race with another partner replaces the pairing. Settings → Forget partner clears the local pairing. Clearing saved game data or switching to an independent profile requires a new invitation.

Test in two separate profiles. Start a race, close both tabs, return in reverse order and use Race together again on both. Verify the same drivers and mode, then forget one partner and reload to confirm the button disappears.
