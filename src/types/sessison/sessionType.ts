import { Session } from "next-auth";

export type SessionExtended = Session & {
  menuEagle?: any;
  authKey?: string;
  userEagle?: any;
  accessToken?: string;
};

export type UserEagle = {
  apps?: any
  defaultClassId?: string
  defaultLang?: string
  defaultSite?: any
  defaultSiteId?: string
  groupSites?: any
  id?: string
  langs?: any
  name?: string
  customer?: string
  isAdmin?: string
  kdAgen?: string
  portCode?: string
  portName?: string
  timeZone?: string
}

export type DefaultSite = {
  groupId?: string
  portCode?: string
  portName?: string
  siteId?: string
}

export type GroupSites = {
  groupSiteId?: string
  groupSiteName?: string
  sites?: any
}
