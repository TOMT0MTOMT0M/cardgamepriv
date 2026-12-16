/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as abo from "../abo.js";
import type * as abuse from "../abuse.js";
import type * as accounts from "../accounts.js";
import type * as admin from "../admin.js";
import type * as adminDash from "../adminDash.js";
import type * as auctions from "../auctions.js";
import type * as auth from "../auth.js";
import type * as avent from "../avent.js";
import type * as battles from "../battles.js";
import type * as binders from "../binders.js";
import type * as cardRarity from "../cardRarity.js";
import type * as cardsCatalog from "../cardsCatalog.js";
import type * as challenges from "../challenges.js";
import type * as chat from "../chat.js";
import type * as contracts from "../contracts.js";
import type * as crons from "../crons.js";
import type * as deals from "../deals.js";
import type * as discordBot from "../discordBot.js";
import type * as discordRoles from "../discordRoles.js";
import type * as dropShots from "../dropShots.js";
import type * as econLib from "../econLib.js";
import type * as economy from "../economy.js";
import type * as events from "../events.js";
import type * as feed from "../feed.js";
import type * as friends from "../friends.js";
import type * as games from "../games.js";
import type * as http from "../http.js";
import type * as i18nServer from "../i18nServer.js";
import type * as imageAgent from "../imageAgent.js";
import type * as imageAgentHttp from "../imageAgentHttp.js";
import type * as imageAgentLib from "../imageAgentLib.js";
import type * as imageAgentRun from "../imageAgentRun.js";
import type * as invRev from "../invRev.js";
import type * as inventory from "../inventory.js";
import type * as labFeedback from "../labFeedback.js";
import type * as lanceurAdmin from "../lanceurAdmin.js";
import type * as launch from "../launch.js";
import type * as launchGate from "../launchGate.js";
import type * as listings from "../listings.js";
import type * as liveUser from "../liveUser.js";
import type * as market from "../market.js";
import type * as migrations from "../migrations.js";
import type * as missions from "../missions.js";
import type * as packs from "../packs.js";
import type * as presence from "../presence.js";
import type * as presse from "../presse.js";
import type * as profiles from "../profiles.js";
import type * as purgedCards from "../purgedCards.js";
import type * as push from "../push.js";
import type * as pushSend from "../pushSend.js";
import type * as pwAuth from "../pwAuth.js";
import type * as rankInc from "../rankInc.js";
import type * as rappels from "../rappels.js";
import type * as referrals from "../referrals.js";
import type * as refundMonde15_12 from "../refundMonde15_12.js";
import type * as returnOrigin from "../returnOrigin.js";
import type * as seasonRecap from "../seasonRecap.js";
import type * as seasons from "../seasons.js";
import type * as session from "../session.js";
import type * as suggestions from "../suggestions.js";
import type * as survey from "../survey.js";
import type * as titleRace from "../titleRace.js";
import type * as titres from "../titres.js";
import type * as trades from "../trades.js";
import type * as users from "../users.js";
import type * as wishes from "../wishes.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  abo: typeof abo;
  abuse: typeof abuse;
  accounts: typeof accounts;
  admin: typeof admin;
  adminDash: typeof adminDash;
  auctions: typeof auctions;
  auth: typeof auth;
  avent: typeof avent;
  battles: typeof battles;
  binders: typeof binders;
  cardRarity: typeof cardRarity;
  cardsCatalog: typeof cardsCatalog;
  challenges: typeof challenges;
  chat: typeof chat;
  contracts: typeof contracts;
  crons: typeof crons;
  deals: typeof deals;
  discordBot: typeof discordBot;
  discordRoles: typeof discordRoles;
  dropShots: typeof dropShots;
  econLib: typeof econLib;
  economy: typeof economy;
  events: typeof events;
  feed: typeof feed;
  friends: typeof friends;
  games: typeof games;
  http: typeof http;
  i18nServer: typeof i18nServer;
  imageAgent: typeof imageAgent;
  imageAgentHttp: typeof imageAgentHttp;
  imageAgentLib: typeof imageAgentLib;
  imageAgentRun: typeof imageAgentRun;
  invRev: typeof invRev;
  inventory: typeof inventory;
  labFeedback: typeof labFeedback;
  lanceurAdmin: typeof lanceurAdmin;
  launch: typeof launch;
  launchGate: typeof launchGate;
  listings: typeof listings;
  liveUser: typeof liveUser;
  market: typeof market;
  migrations: typeof migrations;
  missions: typeof missions;
  packs: typeof packs;
  presence: typeof presence;
  presse: typeof presse;
  profiles: typeof profiles;
  purgedCards: typeof purgedCards;
  push: typeof push;
  pushSend: typeof pushSend;
  pwAuth: typeof pwAuth;
  rankInc: typeof rankInc;
  rappels: typeof rappels;
  referrals: typeof referrals;
  refundMonde15_12: typeof refundMonde15_12;
  returnOrigin: typeof returnOrigin;
  seasonRecap: typeof seasonRecap;
  seasons: typeof seasons;
  session: typeof session;
  suggestions: typeof suggestions;
  survey: typeof survey;
  titleRace: typeof titleRace;
  titres: typeof titres;
  trades: typeof trades;
  users: typeof users;
  wishes: typeof wishes;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
