## [v3.11.2](https://github.com/i18next/i18next-http-middleware/compare/v3.11.1...v3.11.2)
- fix: the TypeScript declaration of `freshPlugin` returns the Fresh middleware instead of `Promise<any>`, so the documented `app.use(freshPlugin(i18next))` type-checks with Fresh 2 (it failed with "Did you forget to use 'await'?"), also for an App without a State type, and without DOM types. The new `FreshI18nState` type describes what the middleware puts on `ctx.state` (`t`, `i18n`, `language`, `languages`, `lng`, `locale`). Thanks [@cailloumajor](https://github.com/cailloumajor) ([#150](https://github.com/i18next/i18next-http-middleware/pull/150))

## [v3.11.1](https://github.com/i18next/i18next-http-middleware/compare/v3.11.0...v3.11.1)
- fix: `missingKeyHandler` passes an error while saving a body that is read async (abc's `ctx.body()` on Deno) on to the framework, like it does for a body read sync. It was an unhandled rejection, which ends the process, and the request never got an answer.

## [v3.11.0](https://github.com/i18next/i18next-http-middleware/compare/v3.10.3...v3.11.0)
Security release. Coordinated disclosure from [@superbot-helper](https://github.com/superbot-helper). See published advisory [GHSA-ccfc-2jr7-wr97](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-ccfc-2jr7-wr97).
- security: `getResourcesHandler` answers a request for more than 40 languages or more than 200 namespaces with a 400. i18next reads every requested language with every namespace, so the work of one request grows with the product of both lists: 500 made-up languages and 500 namespaces in a 3 kB query string asked the backend for 250,000 reads and kept the server busy for 20 seconds, and longer lists for minutes. The limits can be changed with the new `maxLanguages` and `maxNamespaces` options.

## [v3.10.3](https://github.com/i18next/i18next-http-middleware/compare/v3.10.2...v3.10.3)
- fix: the `cookie` detector decodes the language it reads from the `Cookie` header (apps without `cookie-parser`, `@fastify/cookie` or a custom `getCookies`). `cacheUserLanguage` writes the cookie with `encodeURIComponent`, but the value was read back as written, so a cached `sr@latin` came back as `sr%40latin`, failed the language code check and was ignored on the next request. A value that is not valid percent-encoding, like `i18next=%`, is still read as it is and skipped. Thanks [@SudeepGowda55](https://github.com/SudeepGowda55) ([#146](https://github.com/i18next/i18next-http-middleware/pull/146))
- fix: with Koa, the `cookie` detector reads the language from the cookie. `ctx.cookies` is a cookie jar with `get()`, not an object of the cookies, so the default `getCookies` returned nothing and the cookie was never detected. A `req.cookies` with a `get()` function is now skipped and the `Cookie` header is read instead.

## [v3.10.2](https://github.com/i18next/i18next-http-middleware/compare/v3.10.1...v3.10.2)
Security release. Coordinated disclosure from [@superbot-helper](https://github.com/superbot-helper). See published advisory [GHSA-xxvx-vcj6-rjq5](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-xxvx-vcj6-rjq5).
- security: `missingKeyHandler` keeps the shared `i18next.options.ns` as it was. i18next's `saveMissing()` writes each key to the store, which adds its namespace to that list, so requests with made-up namespaces (`POST /locales/add/en/zz1`, `/zz2`, ...) grew the list without end, and every later request through `handle()` walks it: 5,000 such namespaces slowed unrelated requests from 0.4 ms to 1.9 ms until a restart. The missing keys are still saved as before.
- docs: the README now says that `missingKeyHandler` takes writes from anyone who can reach it (every key goes to the backend and stays in memory), so mount it only in development or behind authentication.

## [v3.10.1](https://github.com/i18next/i18next-http-middleware/compare/v3.10.0...v3.10.1)
Security release. Coordinated disclosure from [@superbot-helper](https://github.com/superbot-helper). See published advisory [GHSA-mjcw-gfh6-3cxm](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-mjcw-gfh6-3cxm).
- security: `getResourcesHandler` adds a requested namespace to the shared `i18next.options.ns` only when the backend has it. Every namespace from the request was added and never removed, so requests with made-up names (`?ns=zz1`, `?ns=zz2`, ...) grew the list without end, and every later request through `handle()` walks it when it loads its language: 100,000 such requests slowed unrelated requests from 1 ms to 56 ms until a restart. The 3.9.3 filter only rejected dangerous shapes, not new names. Namespaces the backend has are still added, as before.
- security: `handle()` loads the detected language through the request's own instance instead of the shared one. `loadLanguages()` on the shared instance added every detected language to `i18next.options.preload` for good, and every later request walks that list with a cost that grows with its square: with the default `supportedLngs: false`, 4,000 requests with made-up languages (`?lng=xx1`, ...) slowed unrelated requests from 0.4 ms to 14 ms. The detected language is still loaded before `next()` is called.
- Also update i18next to 27.1.2: made-up languages and namespaces still left about 180 bytes each in i18next's own state and caches, which 27.1.2 bounds.

## [v3.10.0](https://github.com/i18next/i18next-http-middleware/compare/v3.9.11...v3.10.0)
- security: a language from the request (detection, `getResourcesHandler`, `missingKeyHandler`) must now have the shape i18next 26.7 accepts for a language code from outside (its `isSafeLanguageCode`): letters, digits, `-`, `_`, `@` and `.`. The check only blocked path escapes (`..`, `/`, `\`), and with the XSS patterns of the detector a value like `" onmouseover="x()` still became the language, which apps put into `<html lang="...">`. Compatibility note: a value with other characters, like a cookie `i18next=%`, is now skipped instead of becoming the language; codes like `en_US`, `zh_Hant_TW` or `sr@latin` still pass, and i18next 27 refuses such codes from outside as well.
- fix: with i18next 26.7.0 or later, `missingKeyHandler` passes the check of the request's own instance (`req.i18n`) to `saveMissing`, which tells whether the namespace is loaded. i18next checked the newest clone, which under concurrent requests can be another request's.

## [v3.9.11](https://github.com/i18next/i18next-http-middleware/compare/v3.9.10...v3.9.11)
- fix: the `header` detector ignores languages with zero quality in `Accept-Language`, which RFC 9110 defines as not acceptable. `de;q=0` was detected as `de`, and with `supportedLngs: ['en', 'de']` the header `fr, de;q=0` picked `de` because `fr` is not supported. Such languages are now skipped, so detection moves on to the next detector or the fallback language. Languages with a positive quality are ranked as before. Thanks [@lprnmns](https://github.com/lprnmns) ([#145](https://github.com/i18next/i18next-http-middleware/pull/145))

## [v3.9.10](https://github.com/i18next/i18next-http-middleware/compare/v3.9.9...v3.9.10)
- fix: `getResourcesHandler` now waits for an async backend before it sends the response. It filled the resources in the `backendConnector.load()` callback but sent right after `load()` returned, so with i18next-fs-backend, i18next-http-backend or locize the first request for a language or namespace that was not loaded yet got `{}`. With `cache: true` or `NODE_ENV=production` that empty response went out with a 30 day `Cache-Control`, so browsers and CDNs could keep serving it. When the resources are already loaded the handler still sends synchronously; otherwise it returns a promise that sends once loading finished (Express, Fastify, Koa and fetch-API `Response` handlers). Thanks [@nk-batman21](https://github.com/nk-batman21) ([#142](https://github.com/i18next/i18next-http-middleware/pull/142))

## [v3.9.9](https://github.com/i18next/i18next-http-middleware/compare/v3.9.8...v3.9.9)
Security release. Coordinated disclosure from [@adamyordan](https://github.com/adamyordan). See published advisory [GHSA-r4j4-5cw9-pwgj](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-r4j4-5cw9-pwgj).
- security: `utils.setPath` now descends only into own properties, closing an unauthenticated denial of service via prototype-chain traversal in `getResourcesHandler`. The 3.9.3 / 3.9.7 guards denylist `__proto__`, `constructor` and `prototype`, but the path walk decided whether a segment already existed with a truthiness test (`!object[key]`), which is true for every inherited `Object.prototype` member. A request such as `GET /locales/hasOwnProperty/call` therefore walked into `Object.prototype.hasOwnProperty` and overwrote its `.call`, breaking the own-property check i18next itself runs so that every later request in the process returned `500` until restart. `hasOwnProperty` is the fatal one, but the same held for `valueOf`, `toString`, `isPrototypeOf` and the other inherited members the denylist never covered, so adding names to the denylist would not have closed it. Each descent is now gated on `Object.prototype.hasOwnProperty.call(object, key)`, matching the fix i18next core already carries. Legitimate `lng`/`ns` values (including nested namespaces like `a/b`) are unaffected. Pairs with the root-cause fix in `i18next-fs-backend` 2.6.8. Credit: [@adamyordan](https://github.com/adamyordan) ([GHSA-r4j4-5cw9-pwgj](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-r4j4-5cw9-pwgj)).

## [v3.9.8](https://github.com/i18next/i18next-http-middleware/compare/v3.9.7...v3.9.8)
- security: validate `lng`/`ns` in `missingKeyHandler` before forwarding them to `backendConnector.saveMissing()`. The route params were used unvalidated, while the sibling `getResourcesHandler` already filtered them since 3.9.3. Because those values become the `{{lng}}`/`{{ns}}` segments of the backend's `addPath`, and route params arrive percent-decoded, a request such as `POST /locales/add/..%2f..%2f..%2ftmp%2fpwned/x` could write outside the locales directory on `i18next-fs-backend`; `lng=__proto__` additionally reached that backend's `queuedWrites` path walk. Unsafe values now get a `400` and never reach the backend. The same `isSafeLangIdentifier`/`isSafeNsIdentifier` split applies, so legitimate values (including nested namespaces like `a/b`) are unaffected.
- security: apply `utils.isSafeLangIdentifier` to detected languages in `LanguageDetector.detect()`. Detected values come from untrusted request input (querystring, path, cookie, session, header) and were filtered only by `utils.hasXSS`, which targets markup payloads and does not reject `..`, `/`, `\`, control characters or prototype keys. With the default `supportedLngs: false`, i18next resolves any string, so a crafted `?lng=` could reach the backend's `loadPath` as a traversal segment (arbitrary file read on `i18next-fs-backend`, request forgery on `i18next-http-backend`). The check runs after `convertDetectedLanguage`, so a custom converter cannot reintroduce an unsafe value. All five built-in detectors converge on this one filter.

## [v3.9.7](https://github.com/i18next/i18next-http-middleware/compare/v3.9.6...v3.9.7)
Security release — coordinated disclosure from [@codeswhite](https://github.com/codeswhite). See published advisory [GHSA-f49m-vf83-692w](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-f49m-vf83-692w).
- security: extend the `missingKeyHandler` prototype-pollution guard to also reject dotted (or otherwise `keySeparator`-segmented) keys whose segments contain `__proto__`, `constructor`, or `prototype`. The 3.9.3 fix blocked the literal keys but missed dotted variants like `__proto__.polluted`, which downstream backends that split the missing-key string on `keySeparator` before persisting (notably `i18next-fs-backend` ≤ 2.6.5 in its now-patched `writeFile()` path) walked into `Object.prototype`. New `utils.hasUnsafeKeySegment(key, keySeparator)` helper is now used by `missingKeyHandler`; the configured `i18next.options.keySeparator` is honoured (default `.`; `false` disables segment splitting and only the literal-key denylist applies). Pairs with the root-cause fix in `i18next-fs-backend` 2.6.6. Credit: [@codeswhite](https://github.com/codeswhite) ([GHSA-f49m-vf83-692w](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-f49m-vf83-692w)).

## [v3.9.6](https://github.com/i18next/i18next-http-middleware/compare/v3.9.5...v3.9.6)

- Fix cookie header being overwritten instead of appended
[#126](https://github.com/i18next/i18next-http-middleware/pull/126)

## [v3.9.5](https://github.com/i18next/i18next-http-middleware/compare/v3.9.4...v3.9.5)
- fix: allow forward slashes in `ns` values so nested namespace names (mapping to subfolder locale layouts such as `public/locales/en/a/b.json` on fs-backend, `/locales/en/a/b.json` on http-backend) are no longer dropped by `getResourcesHandler`. 3.9.3's security fix applied the same strict identifier check to both `lng` and `ns` via `utils.isSafeIdentifier`, which was correct for `lng` (no BCP-47 shape contains `/`) but over-strict for `ns` — nested namespaces containing `/` were never officially supported, but the behaviour fell out of the implicit string-substitution semantics of the backend `loadPath` and is common enough in the wild to be worth accommodating. `isSafeIdentifier` is now split into `isSafeLangIdentifier` (strict — still rejects `/`) and `isSafeNsIdentifier` (loose — allows `/` but still rejects `..`, `\`, control chars, prototype keys, and oversized inputs). `isSafeIdentifier` is kept as a backwards-compatible alias for the strict check. The 3.9.3 security fix remains in force for every concrete attack pattern from the original advisory.

## [v3.9.4](https://github.com/i18next/i18next-http-middleware/compare/v3.9.3...v3.9.4)
- Add `Set-Cookie` header to response in Fresh plugin so language preference persists across reloads/new tabs [#125](https://github.com/i18next/i18next-http-middleware/pull/125)

## [v3.9.3](https://github.com/i18next/i18next-http-middleware/compare/v3.9.2...v3.9.3)
Security release — all issues found via an internal audit. See published GHSA advisories [GHSA-5fgg-jcpf-8jjw](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-5fgg-jcpf-8jjw) and [GHSA-c3h8-g69v-pjrg](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-c3h8-g69v-pjrg).
- security: guard `utils.setPath` against prototype pollution via crafted `lng`/`ns` in `getResourcesHandler` ([GHSA-5fgg-jcpf-8jjw](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-5fgg-jcpf-8jjw))
- security: sanitise `Content-Language` response header to prevent CRLF injection / unhandled `ERR_INVALID_CHAR` crash via unsanitised language codes ([GHSA-c3h8-g69v-pjrg](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-c3h8-g69v-pjrg))
- security: skip inherited/prototype-polluting keys (`__proto__`, `constructor`, `prototype`) in `missingKeyHandler` request body ([GHSA-5fgg-jcpf-8jjw](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-5fgg-jcpf-8jjw))
- security: filter unsafe `lng`/`ns` values in `getResourcesHandler` (reject path-traversal, path separators, control characters, prototype keys, over-long inputs) to prevent path traversal / SSRF via the backend connector and unbounded growth of the shared `i18next.options.ns` array. Any legitimate language code shape is still accepted — i18next permits arbitrary codes ([FAQ](https://www.i18next.com/how-to/faq#how-should-the-language-codes-be-formatted)) ([GHSA-5fgg-jcpf-8jjw](https://github.com/i18next/i18next-http-middleware/security/advisories/GHSA-5fgg-jcpf-8jjw))
- security: `hasXSS` regex now catches event handlers in any attribute position (previously only matched when the handler was the first attribute; e.g. `<input autofocus onfocus=…>` bypassed the filter)
- security: automatically set the `Secure` flag on the language cookie when `cookieSameSite: 'none'` — browsers reject `SameSite=None` without `Secure`
- chore: ignore `.env*` and `*.pem`/`*.key` files in `.gitignore`

## [v3.9.2](https://github.com/i18next/i18next-http-middleware/compare/v3.9.1...v3.9.2)
- TS definition for default export [#100](https://github.com/i18next/i18next-http-middleware/issues/100)

## [v3.9.1](https://github.com/i18next/i18next-http-middleware/compare/v3.9.0...v3.9.1)
- Adds missing TS declaration and options argument. [#99](https://github.com/i18next/i18next-http-middleware/pull/99)

## [v3.9.0](https://github.com/i18next/i18next-http-middleware/compare/v3.8.3...v3.9.0)
- Fresh 2 support [#98](https://github.com/i18next/i18next-http-middleware/pull/98)

## [v3.8.3](https://github.com/i18next/i18next-http-middleware/compare/v3.8.2...v3.8.3)
- Supports the parsing of Deno headers (fixes [#94](https://github.com/i18next/i18next-http-middleware/issues/94)) [#95](https://github.com/i18next/i18next-http-middleware/pull/95)

## [v3.8.2](https://github.com/i18next/i18next-http-middleware/compare/v3.8.1...v3.8.2)
- fix: properly handle fallbackLng when configured as an object with `default` property or language-specific fallback chains [#92](https://github.com/i18next/i18next-http-middleware/issues/92)

## [v3.8.1](https://github.com/i18next/i18next-http-middleware/compare/v3.8.0...v3.8.1)
- Try to fix Language detector doesn't fall back to basic language when dialect is present [#91](https://github.com/i18next/i18next-http-middleware/issues/91) by making sure fix for [#26](https://github.com/i18next/i18next-http-middleware/issues/26) is still working

## [v3.8.0](https://github.com/i18next/i18next-http-middleware/compare/v3.7.4...v3.8.0)
- Introduce 'cookieHttpOnly' option to configure HttpOnly cookie [#89](https://github.com/i18next/i18next-http-middleware/pull/89)

## [v3.7.4](https://github.com/i18next/i18next-http-middleware/compare/v3.7.3...v3.7.4)
- check for common xss attack patterns on detected language

## [v3.7.3](https://github.com/i18next/i18next-http-middleware/compare/v3.7.2...v3.7.3)
- add shortcut for resolvedLanguage

## [v3.7.2](https://github.com/i18next/i18next-http-middleware/compare/v3.7.1...v3.7.2)
- fix: Fastify no longer complains about the type [#83](https://github.com/i18next/i18next-http-middleware/pull/83)

## [v3.7.1](https://github.com/i18next/i18next-http-middleware/compare/v3.7.0...v3.7.1)
- Just to be sure, sanitize the Content-Language response header. (Eventhough there is no known/reproducible vulnerability yet #80)

## [v3.7.0](https://github.com/i18next/i18next-http-middleware/compare/v3.6.0...v3.7.0)
- support i18next v24

## [v3.6.0](https://github.com/i18next/i18next-http-middleware/compare/v3.5.0...v3.6.0)
- introduce convertDetectedLanguage option

## [v3.5.0](https://github.com/i18next/i18next-http-middleware/compare/v3.4.1...v3.5.0)
- fix: separate cjs and mjs typings

## [v3.4.1](https://github.com/i18next/i18next-http-middleware/compare/v3.4.0...v3.4.1)
- fix(languageDetector): handle es-419 special case [#65](https://github.com/i18next/i18next-http-middleware/pull/65)

## [v3.4.0](https://github.com/i18next/i18next-http-middleware/compare/v3.3.2...v3.4.0)
- support koa [#61](https://github.com/i18next/i18next-http-middleware/issues/61)

## [v3.3.2](https://github.com/i18next/i18next-http-middleware/compare/v3.3.1...v3.3.2)
- deno: oak fix [#59](https://github.com/i18next/i18next-http-middleware/issues/59)

## [v3.3.1](https://github.com/i18next/i18next-http-middleware/compare/v3.3.0...v3.3.1)
- Support TS5 types exports

## [v3.3.0](https://github.com/i18next/i18next-http-middleware/compare/v3.2.2...v3.3.0)
- fallback in getResourcesHandler to check also in route params

## [v3.2.2](https://github.com/i18next/i18next-http-middleware/compare/v3.2.1...v3.2.2)
- optimize header based language detection for 3 char languages [#54](https://github.com/i18next/i18next-http-middleware/issues/54)

## [v3.2.1](https://github.com/i18next/i18next-http-middleware/compare/v3.2.0...v3.2.1)
- fix issue missing i18n.t and t functions before authenticating [#52](https://github.com/i18next/i18next-http-middleware/pull/52)

## [v3.2.0](https://github.com/i18next/i18next-http-middleware/compare/v3.1.6...v3.2.0)
- HapiJs support [#50](https://github.com/i18next/i18next-http-middleware/pull/50)

## [v3.1.6](https://github.com/i18next/i18next-http-middleware/compare/v3.1.5...v3.1.6)
- add Fastify type support [#47](https://github.com/i18next/i18next-http-middleware/pull/47)

## [v3.1.5](https://github.com/i18next/i18next-http-middleware/compare/v3.1.4...v3.1.5)
- fallbackLng option can also be a function

## [v3.1.4](https://github.com/i18next/i18next-http-middleware/compare/v3.1.3...v3.1.4)
- fix for [point-of-view](https://github.com/fastify/point-of-view)
- update all dependencies

## [v3.1.3](https://github.com/i18next/i18next-http-middleware/compare/v3.1.2...v3.1.3)
- optimize getQuery() function to check if req.query is iterable

## [v3.1.2](https://github.com/i18next/i18next-http-middleware/compare/v3.1.1...v3.1.2)
- fix the type of the lookup method [#37](https://github.com/i18next/i18next-http-middleware/pull/37)

## [v3.1.1](https://github.com/i18next/i18next-http-middleware/compare/v3.1.0...v3.1.1)
- make sure no undefined language is detected

## [v3.1.0](https://github.com/i18next/i18next-http-middleware/compare/v3.0.6...v3.1.0)
- added types

## [v3.0.6](https://github.com/i18next/i18next-http-middleware/compare/v3.0.5...v3.0.6)
- ignoreCase option true by default

## [v3.0.5](https://github.com/i18next/i18next-http-middleware/compare/v3.0.4...v3.0.5)
- introduce ignoreCase option

## [v3.0.4](https://github.com/i18next/i18next-http-middleware/compare/v3.0.3...v3.0.4)
- fix language detection algorithm to handle fallbackLng correctly

## [v3.0.3](https://github.com/i18next/i18next-http-middleware/compare/v3.0.2...v3.0.3)
- prevent URIError with cookie language detector

## [v3.0.2](https://github.com/i18next/i18next-http-middleware/compare/v3.0.1...v3.0.2)
- transpile also esm

## [v3.0.1](https://github.com/i18next/i18next-http-middleware/compare/v3.0.0...v3.0.1)
- introduce lookupHeaderRegex option

## [v3.0.0](https://github.com/i18next/i18next-http-middleware/compare/v2.1.2...v3.0.0)
- **BREAKING** needs i18next >= 19.5.0
- let i18next figure out which detected lng is best match

## [v2.1.2](https://github.com/i18next/i18next-http-middleware/compare/v2.1.1...v2.1.2)
- fix: get whitelist from correct property

## [v2.1.1](https://github.com/i18next/i18next-http-middleware/compare/v2.1.0...v2.1.1)
- extend httpFunctions getQuery to handle some edge cases

## [v2.1.0](https://github.com/i18next/i18next-http-middleware/compare/v2.0.0...v2.1.0)
- LanguageDetector: cookie, new option: cookiePath

## [v2.0.0](https://github.com/i18next/i18next-http-middleware/compare/v1.3.1...v2.0.0)
- potentially BREAKING: change cookie defaults: cookieSameSite: 'strict'
