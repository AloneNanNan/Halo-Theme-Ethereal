import type { AUTO_MODE, DARK_MODE, LIGHT_MODE } from "../constants/constants";

export interface ThemeConfig {
  layout: Layout;
  style: Style;
  sidebar: Sidebar;
  extendPages: ExtendPages;
  post: Post;
  footer: Footer;
  links: Links;
  external_link: ExternalLink;
}

export interface ExtendPages {
  friends?: Friends;
  timeline?: Timeline;
  skills?: Skills;
  about?: About;
}

export interface WelcomePopupConfig {
  enable?: boolean;
  position?: string;
  title?: string;
  template?: string;
  fallbackLocation?: string;
}

export interface ThemeColor {
  hue: number;
}

export interface BannerStyle {
  mode?: string;
  src: string;
  showPauseBtn?: boolean;
  carousel?: BannerCarousel;
  useMobileSrc?: boolean;
  mobile?: BannerMobile;
  position: string;
  credit: Credit;
}

export interface BannerMobile {
  mode?: string;
  src?: string;
  images?: string[];
}

export interface BannerCarousel {
  images?: string[];
  effect?: string;
  dots?: boolean;
  preloadCount?: number;
  dwellMs?: number;
}

export interface BannerText {
  enable?: boolean;
  title?: string;
  titleFontSize?: string;
  subtitles?: string;
  subtitleFontSize?: string;
  subtitleEffect?: string;
  links?: BannerTextLinks;
}

export interface BannerTextLinks {
  items?: BannerLinkItem[];
}

export interface BannerLinkItem {
  icon?: { value?: string };
  name?: string;
  url?: string;
}

export interface Credit {
  enable: boolean;
  text: string;
  url: string;
}

export interface Layout {
  bannerLayout: BannerLayout;
  mobileMenu?: MobileMenuConfig;
  pageLayout: PageLayout;
  postList?: PostList;
  floatingButtons?: FloatingButtons;
  welcome?: WelcomePopupConfig;
}

export interface BannerLayout {
  displayMode?: "disabled" | "banner" | "fullscreen" | "transparent";
  fullscreenLayout?: "classic" | "hero";
  wallpaperOpacity?: number;
  wallpaperBlur?: number;
  cardOpacity?: number;
}

export interface MobileMenuConfig {
  logo?: string;
  logoDark?: string;
  logoHeight?: number;
  showTitle?: boolean;
  menu?: string;
  style?: "accordion" | "drawer";
  navbarFixed?: boolean;
  enable_user_panel?: boolean;
  enable_change_language?: boolean;
  enable_change_color_scheme?: boolean;
  visitorStyle?: VisitorStyleConfig;
}

export interface VisitorStyleConfig {
  enable?: boolean;
  appearance?: boolean;
  wallpaper?: boolean;
  effects?: boolean;
}

export interface PageLayout {
  layoutMode: string;
  rightSidebarMode?: boolean;
  categoryNav?: CategoryNav;
  momentsBar?: MomentsBar;
}

export interface CategoryNav {
  enable?: boolean;
}

export interface MomentsBar {
  enable?: boolean;
  count?: number;
}

export interface PostList {
  defaultMode?: "list" | "grid";
  list?: PostListList;
  descriptionLines?: number;
  grid?: PostListGrid;
}

export interface PostListList {
  coverPosition?: "right" | "left";
  coverRatio?: "fill" | "fixed16x9";
}

export interface PostListGrid {
  masonry?: boolean;
  coverFullWidth?: boolean;
  coverAutoHeight?: boolean;
}

export interface Style {
  bannerStyle: BannerStyle;
  bannerText?: BannerText;
  themeColor: ThemeColor;
  colorScheme?: ColorScheme;
  language?: ThemeLanguage;
  styleSwitches?: StyleSwitches;
  animationSpeed?: AnimationSpeed;
  externalFont?: ExternalFont;
}

export interface ThemeLanguage {
  defaultLanguage?: "auto" | "zh-CN" | "zh-TW" | "en";
}

export interface AnimationSpeed {
  speedTier?: "relaxed" | "balanced" | "snappy" | "custom";
  speedCustom?: {
    swup?: number;
    entry?: number;
    entryStep?: number;
    entryMax?: number;
    contentDelay?: number;
    scroll?: number;
    float?: number;
    banner?: number;
    carouselTransition?: number;
  };
}

export interface ColorScheme {
  color_scheme: string;
  colorSchemeAnimation?: ColorSchemeAnimation;
}

export interface ColorSchemeAnimation {
  style?: "fade" | "circle" | "none";
}

export interface ExternalFont {
  enable?: boolean;
  fontFile?: string;
  family?: string;
}

export interface StyleSwitches {
  banner_wave?: boolean | "enabled" | "disabled" | "desktop_only";
  navbar_blur?: boolean;
  card_hover_lift?: boolean;
  card_border?: boolean;
  card_follow_theme?: boolean;
  sakura?: boolean;
}

export interface FloatingButtons {
  enable_back_to_top?: boolean;
  enable_back_to_home?: boolean;
  enable_back_to_comment?: boolean;
  enable_toc?: boolean;
  customButtons?: FloatingCustomButton[];
}

export interface FloatingCustomButton {
  name: string;
  icon?: { value?: string };
  url: string;
}

export interface Friends {
  pageSize: number;
  fetchLimit: number;
  enable_random_fish?: boolean;
}

export interface Timeline {
  pageSize?: number;
  entries?: TimelineEntries;
}

export interface TimelineEntries {
  items?: TimelineItem[];
}

export interface TimelineItem {
  title: string;
  type?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  organization?: string;
  position?: string;
  skills?: string;
  achievements?: string;
  links?: string;
  icon?: { value?: string };
  color?: string;
  featured?: boolean;
}

export interface Skills {
  pageSize?: number;
  entries?: SkillEntries;
}

export interface SkillEntries {
  items?: SkillItem[];
}

export interface SkillItem {
  name: string;
  description?: string;
  icon?: { value?: string };
  category?: string;
  level?: string;
  years?: number;
  months?: number;
  color?: string;
}

export interface About {
  identity?: AboutIdentity;
  nav?: AboutNav;
  intro?: AboutIntro;
  projects?: AboutProjects;
  activity?: AboutActivity;
  skills?: AboutSkills;
  friends?: AboutFriends;
  contact?: AboutContact;
  subscribe?: AboutSubscribe;
  footer?: AboutFooter;
}

export interface AboutIdentity {
  enable?: boolean;
  avatar?: string;
  name?: string;
  roles?: string;
  tagline?: string;
  status?: string;
  actions?: AboutIdentityAction[];
}

export interface AboutIntro {
  enable?: boolean;
  quote?: string;
  intro?: string;
}

export interface AboutIdentityAction {
  label?: string;
  icon?: { value?: string };
  url?: string;
}

export interface AboutNav {
  enable?: boolean;
  items?: AboutNavItem[];
}

export interface AboutNavItem {
  label?: string;
  icon?: { value?: string };
  url?: string;
}

export interface AboutProjects {
  enable?: boolean;
  /**
   * 显示几个项目（默认 4）。
   * 注意：Halo FormKit 的 number 字段实际存出来的可能是字符串，模板侧取数前
   * 必须先经 #conversions.convert(..., 'java.lang.Integer') 再传给 Finder。
   */
  count?: number | string;
  showMore?: boolean;
}

export interface AboutActivity {
  enable?: boolean;
  count?: number | string;
}

export interface AboutSkills {
  enable?: boolean;
  showMore?: boolean;
  url?: string;
}

export interface AboutFriends {
  enable?: boolean;
  count?: number | string;
}

export interface AboutContact {
  enable?: boolean;
}

export interface AboutSubscribe {
  enable?: boolean;
}

export interface AboutFooter {
  enable?: boolean;
  eyebrow?: string;
  motto?: string;
  linkItems?: AboutFooterLinkItem[];
}

export interface AboutFooterLinkItem {
  label?: string;
  icon?: { value?: string };
  url?: string;
}

export interface Sidebar {
  widgetsConfig: WidgetsConfig;
  profile: SidebarProfile;
  announcement?: AnnouncementConfig;
  siteStats?: SidebarSiteStats;
  weather?: SidebarWeather;
  hitokoto?: SidebarHitokoto;
  music?: SidebarMusic;
  schedule?: SidebarSchedule;
  calendar?: SidebarCalendar;
}

export interface SidebarSiteStats {
  items?: string[];
  site_start_date?: string;
}

export interface SidebarWeather {
  tencent_key?: string;
  default_city?: string;
}

export interface SidebarHitokoto {
  hitokoto_api?: string;
  fallback_text?: string;
  fallback_source?: string;
}

export interface SidebarMusic {
  server?: string;
  type?: string;
  id?: string;
  play_mode?: string;
  volume?: number;
  music_api?: string;
}

export interface SidebarSchedule {
  limit?: number;
}

export interface SidebarCalendar {
  showHeatmap?: boolean;
}

export interface WidgetsConfig {
  widgets: Widget[];
  rightWidgets?: Widget[];
  mobileWidgets?: Widget[];
}

export interface AnnouncementConfig {
  content?: string;
  enable_html?: boolean;
  content_height?: number;
  closable?: boolean;
  link?: AnnouncementLink;
}

export interface AnnouncementLink {
  enable?: boolean;
  text?: string;
  url?: string;
  external?: boolean;
}

export interface SidebarProfile {
  name: string;
  bio: string;
  avatar: string;
  url: string;
  statusSettings?: SidebarProfileStatusSettings;
  social_media: SocialMedum[];
}

export interface SidebarProfileStatusSettings {
  enable?: boolean;
  status?: string;
  statusText?: SidebarProfileStatusText;
}

export interface SidebarProfileStatusText {
  online?: string;
  energetic?: string;
  emo?: string;
  study?: string;
  busy?: string;
  dnd?: string;
  sleep?: string;
  away?: string;
}

export interface Widget {
  value: string;
  sticky?: boolean;
  name?: string;
  html?: string;
}

export interface SocialMedum {
  social_icon?: { value?: string };
  icon?: string;
  url: string;
  text?: string;
  url_type?: string;
  name?: string;
  custom_icon?: string;
}

export interface Post {
  license: License;
  contentDisplay: ContentDisplay;
  toc: Toc;
  summary?: PostSummary;
  actionBar?: PostActionBar;
  recommend?: PostRecommend;
}

export interface PostRecommend {
  related?: boolean;
  random?: boolean;
}

export interface PostActionBar {
  enable?: boolean;
  like?: boolean;
  share?: boolean;
  reward?: boolean;
  rewardSetting?: {
    page_enable?: boolean;
  };
}

export interface License {
  enable: boolean;
  name: string;
  url: string;
}

export interface ContentDisplay {
  showCover?: boolean;
  content_size: string;
  content_theme: string;
}

export interface Toc {
  enable_toc: boolean;
  position?: "left" | "right";
  toc_depth: number;
}

export interface PostSummary {
  enable_summary: boolean;
  summary_title: string;
  summaryEffect?: string;
}

export interface Footer {
  styleConfig?: FooterStyleConfig;
  copyright?: FooterCopyright;
  beian: Beian;
  displayLinks: FooterDisplayLinks;
  customLinks?: FooterCustomLinks;
  friendLinks?: FooterFriendLinks;
}

export interface FooterStyleConfig {
  style?: "classic" | "card";
  divider?: FooterDividerConfig;
}

export interface FooterCopyright {
  year?: string;
}

export interface FooterDividerConfig {
  style?: "classic" | "star";
}

export interface FooterFriendLinks {
  enable_friend_links?: boolean;
  is_home_only?: boolean;
  show_apply_btn?: boolean;
  /**
   * 最多显示条数，0 表示全部显示。
   * 注意：Halo FormKit 的 number 字段实际存出来的可能是字符串，模板侧必须
   * 先做类型转换（见 FooterFriendLinks.astro 的 hbfMaxItems）再参与比较，
   * 所以这里放宽为 number | string，避免写出看似安全的数值比较。
   */
  max_items?: number | string;
}

export interface FooterCustomLinks {
  items?: FooterCustomLink[];
}

export interface Beian {
  gongan_link: string;
  icp_link: string;
  gongan_text: string;
  icp_text: string;
}

export interface FooterDisplayLinks {
  enable_privacy: boolean;
  privacy_url: string;
  enable_rss: boolean;
  enable_sitemap: boolean;
}

export interface FooterCustomLink {
  name: string;
  url: string;
  html?: string;
}

export interface Links {
  features: LinksFeatures;
  ownerInfo: LinksOwnerInfo;
  applyFlow?: LinksApplyFlow;
  accordionPanel?: LinksAccordionPanel;
}

export interface LinksApplyFlow {
  applySteps?: ApplyStep[];
}

export interface ApplyStep {
  title: string;
  desc: string;
}

export interface LinksAccordionPanel {
  accordions?: AccordionItem[];
}

export interface AccordionItem {
  title: string;
  icon?: { value?: string };
  content: string;
}

export interface LinksFeatures {
  enable_comment: boolean;
  enable_apply_btn: boolean;
  enable_random_visit: boolean;
  /**
   * 头像排列最大数量（1~20，默认 10）。
   * 注意：Halo FormKit 的 number 字段实际存出来的可能是字符串，模板侧需先经
   * #conversions.convert(..., 'java.lang.Integer') 再参与比较。
   */
  avatar_max?: number | string;
  random_visit_groups: string;
  enable_search: boolean;
}

export interface LinksOwnerInfo {
  owner_avatar: string;
  owner_name: string;
  owner_description: string;
  owner_url: string;
  owner_rss: string;
}

export interface ExternalLink {
  enable_redirect?: boolean;
  redirect_delay?: number;
  redirect_prompt?: string;
  avatar?: string;
  open_new_window?: boolean;
  whitelist?: string;
}

export type LIGHT_DARK_MODE =
  typeof LIGHT_MODE | typeof DARK_MODE | typeof AUTO_MODE;
