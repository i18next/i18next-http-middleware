import {
  getResourcesHandler,
  missingKeyHandler,
  addRoute,
  handle,
  freshPlugin,
  FreshI18nState,
  plugin,
  LanguageDetector,
} from "../../index";
import { expectNotType, expectType } from "tsd";
import {
  Handler,
  Application,
  Request,
  Response,
} from "express-serve-static-core";
import i18next from "i18next";

const noop = () => {};

expectType<Handler>(handle(i18next));

expectType<void>(plugin({}, { i18next: i18next }, noop));

expectType<Handler>(getResourcesHandler(i18next));

expectType<Handler>(missingKeyHandler(i18next));

expectType<void>(
  addRoute(i18next, "/path", ["en"], <Application>{}, "get", noop)
);

const languageDetector = new LanguageDetector();

expectType<void>(languageDetector.init({}));

expectType<void>(
  languageDetector.addDetector({
    name: "testDetector",
    lookup: () => "en",
    cacheUserLanguage: noop,
  })
);

expectType<void>(languageDetector.detect(<Request>{}, <Response>{}, ["en"]));

expectType<void>(
  languageDetector.cacheUserLanguage(<Request>{}, <Response>{}, "en", true)
);

const freshMiddleware = freshPlugin(i18next);
// Fresh's own types are not a dependency: a response with headers stands in for Response
interface FreshResponse { headers: { get(name: string): string | null } }
declare const freshContext: {
  state: { appConfig: object };
  req: unknown;
  next(): Promise<FreshResponse>;
};
expectType<Promise<FreshResponse>>(freshMiddleware(freshContext));
// `new App()` without a State type gives the middleware `state: unknown`
declare const untypedFreshContext: { state: unknown; req: unknown; next(): Promise<FreshResponse> };
expectType<Promise<FreshResponse>>(freshMiddleware(untypedFreshContext));

declare const freshState: FreshI18nState;
expectNotType<any>(freshState);
expectType<typeof i18next.t>(freshState.t);
expectType<string | undefined>(freshState.language);
expectType<string | undefined>(freshState.lng);
expectType<string | undefined>(freshState.locale);
expectType<string[]>(freshState.languages);
