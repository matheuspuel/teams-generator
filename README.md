# Teams Generator

[![badge](https://PlayBadges.pavi2410.me/badge/downloads?id=dev.matheuspuel.sorteiotimes&pretty)](https://play.google.com/store/apps/details?id=dev.matheuspuel.sorteiotimes)

Distribution of players to each team in a balanced way, considering the number of players, the preferred position of each player and the skill level.

<a href='https://play.google.com/store/apps/details?id=dev.matheuspuel.sorteiotimes'><img alt='Get it on Google Play' src='https://play.google.com/intl/en_us/badges/images/generic/en_badge_web_generic.png' height="70" width="180"/></a>

<img src="https://github.com/matheuspuel/sorteio-times/assets/41768371/25ed5a66-515f-4b4a-8f90-68b7b7b7039e" width=20%>
<img src="https://github.com/matheuspuel/teams-generator/assets/41768371/222c77b2-37ba-483c-a25f-7ea30244149e" width=20%>
<img src="https://github.com/matheuspuel/teams-generator/assets/41768371/acc77fd7-b531-401e-9234-d17e6a81c105" width=20%>
<img src="https://github.com/matheuspuel/teams-generator/assets/41768371/e0ee9907-bf8c-46e6-a771-0a3ed546799c" width=20%>

### Built with

- [React Native](https://reactnative.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Effect](https://www.effect.website/)

### Development

[Bun](https://bun.sh/) is used as package manager, script runner and test runner.

```sh
bun install
bun run start # Start the development server
bun run android # Build and run the app on Android
bun run ios # Build and run the app on iOS
bun run web # Open the app on the browser
```

#### Tests

```sh
bun run check # Type check and unit tests
bun run test:coverage # Unit tests with coverage
bun run test:e2e # End-to-end tests, using the web version of the app
```

The end-to-end tests need a browser, that can be installed with `bunx playwright install chromium`.
