-- Shimlar database schema.
--
-- The original dump was never published. This was rebuilt from the queries in
-- httpdocs/ and incz/. Many inserts there are positional (INSERT INTO x VALUES
-- (...) with no column list), so COLUMN ORDER AND COUNT MATTER: do not reorder
-- or add columns to Players, Stats, Inventory, Housing, Kingdoms, Quests,
-- Messages, Market, Transfers, Modactions, Ipban or chat1-4.
-- Columns called spare* exist in those inserts but nothing reads them, so their
-- original names are unknown.
--
-- Needs sql_mode='' (the code inserts '' and 'x' into integer columns).

CREATE TABLE Players (
  Id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(20) NOT NULL,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(60) NOT NULL DEFAULT '',
  surname VARCHAR(20) NOT NULL DEFAULT '',
  loc_x INT NOT NULL DEFAULT 1,
  loc_y INT NOT NULL DEFAULT 1,
  loc_zone INT NOT NULL DEFAULT 0,
  channels INT NOT NULL DEFAULT 0 COMMENT '0 player, 8 cursed, 10/11 mod, 12/20 archwizard, 19 lowercase, 66 muted',
  banned INT NOT NULL DEFAULT 0 COMMENT '100 = banned',
  wrong_pw INT NOT NULL DEFAULT 0,
  qnum INT NOT NULL DEFAULT 0,
  qhd INT NOT NULL DEFAULT 0 COMMENT 'hours until next quest',
  quests INT NOT NULL DEFAULT 0,
  mhd INT NOT NULL DEFAULT 0 COMMENT 'mute hours left',
  jhd INT NOT NULL DEFAULT 0 COMMENT 'jail hours left',
  fire_m INT NOT NULL DEFAULT 0,
  cold_m INT NOT NULL DEFAULT 0,
  air_m INT NOT NULL DEFAULT 0,
  arcane_m INT NOT NULL DEFAULT 0,
  sword_m INT NOT NULL DEFAULT 0,
  axe_m INT NOT NULL DEFAULT 0,
  staff_m INT NOT NULL DEFAULT 0,
  mace_m INT NOT NULL DEFAULT 0,
  armor_m INT NOT NULL DEFAULT 0,
  double_m INT NOT NULL DEFAULT 1,
  ax_time DATETIME NOT NULL,
  lastaction VARCHAR(4) NOT NULL DEFAULT '',
  act_time DATETIME NOT NULL,
  lastchat INT NOT NULL DEFAULT 1,
  lastrole INT NOT NULL DEFAULT 1,
  lastsale INT NOT NULL DEFAULT 1,
  lastclan INT NOT NULL DEFAULT 1,
  last_ip VARCHAR(45) NOT NULL DEFAULT '',
  ign INT NOT NULL DEFAULT 0,
  pstatus INT NOT NULL DEFAULT 0 COMMENT '1 = email validated',
  spare1 INT NOT NULL DEFAULT 0,
  login VARCHAR(20) NOT NULL,
  UNIQUE KEY name (name), UNIQUE KEY login (login), KEY loc (loc_zone, loc_x, loc_y)
);

CREATE TABLE Stats (
  Id INT NOT NULL PRIMARY KEY,
  name VARCHAR(20) NOT NULL,
  clan INT NOT NULL DEFAULT 0,
  race INT NOT NULL DEFAULT 0 COMMENT '+100 = female',
  str BIGINT NOT NULL,
  dex BIGINT NOT NULL,
  vit BIGINT NOT NULL,
  ntl BIGINT NOT NULL,
  wis BIGINT NOT NULL,
  health BIGINT NOT NULL,
  exp BIGINT NOT NULL DEFAULT 0,
  gold BIGINT NOT NULL DEFAULT 0,
  banked BIGINT NOT NULL DEFAULT 0,
  lvl INT NOT NULL DEFAULT 1,
  freelvl INT NOT NULL DEFAULT 0,
  status INT NOT NULL DEFAULT 0 COMMENT 'current monster; 999 hunt, 1000 duel',
  e_health BIGINT NOT NULL DEFAULT 0,
  fmt INT NOT NULL DEFAULT 1,
  align INT NOT NULL DEFAULT 0,
  tef INT NOT NULL DEFAULT 0 COMMENT 'tavern drink effect',
  fight_time DATETIME NOT NULL,
  opponent INT NOT NULL DEFAULT 0,
  tfc INT NOT NULL DEFAULT 0 COMMENT 'tavern drinks left',
  pk_time DATETIME NOT NULL,
  spare1 DATETIME NOT NULL,
  stopRP INT NOT NULL DEFAULT 0,
  stopSales INT NOT NULL DEFAULT 0,
  PKill INT NOT NULL DEFAULT 0,
  turns INT NOT NULL DEFAULT 1080,
  tstatus INT NOT NULL DEFAULT 0 COMMENT '1 = turn based',
  fame BIGINT NOT NULL DEFAULT 0,
  KEY name (name), KEY clan (clan),
  KEY rank_lvl (tstatus, lvl, exp), KEY rank_gold (tstatus, banked), KEY rank_align (align)
);

-- Item code: type*1000000 + class*10000 + gem2*100 + gem1 (1-99 = loose gem)
CREATE TABLE Inventory (
  Id INT NOT NULL PRIMARY KEY,
  pname VARCHAR(20) NOT NULL,
  i1 INT NOT NULL DEFAULT 0,
  i2 INT NOT NULL DEFAULT 0,
  i3 INT NOT NULL DEFAULT 0,
  i4 INT NOT NULL DEFAULT 0,
  i5 INT NOT NULL DEFAULT 0,
  i6 INT NOT NULL DEFAULT 0,
  i7 INT NOT NULL DEFAULT 0,
  i8 INT NOT NULL DEFAULT 0,
  i9 INT NOT NULL DEFAULT 0,
  i10 INT NOT NULL DEFAULT 0,
  i11 INT NOT NULL DEFAULT 0,
  i12 INT NOT NULL DEFAULT 0,
  i13 INT NOT NULL DEFAULT 0,
  i14 INT NOT NULL DEFAULT 0,
  i15 INT NOT NULL DEFAULT 0,
  i16 INT NOT NULL DEFAULT 0,
  i17 INT NOT NULL DEFAULT 0,
  i18 INT NOT NULL DEFAULT 0,
  i19 INT NOT NULL DEFAULT 0,
  i20 INT NOT NULL DEFAULT 0,
  i21 INT NOT NULL DEFAULT 0,
  i22 INT NOT NULL DEFAULT 0,
  i23 INT NOT NULL DEFAULT 0,
  i24 INT NOT NULL DEFAULT 0,
  i25 INT NOT NULL DEFAULT 0,
  i26 INT NOT NULL DEFAULT 0,
  i27 INT NOT NULL DEFAULT 0,
  i28 INT NOT NULL DEFAULT 0,
  i29 INT NOT NULL DEFAULT 0,
  i30 INT NOT NULL DEFAULT 0,
  lhand INT NOT NULL DEFAULT 0,
  rhand INT NOT NULL DEFAULT 0,
  spellone INT NOT NULL DEFAULT 0,
  spelltwo INT NOT NULL DEFAULT 0,
  armor INT NOT NULL DEFAULT 0,
  accx INT NOT NULL DEFAULT 0,
  tradex INT NOT NULL DEFAULT 0,
  checked INT NOT NULL DEFAULT 0,
  KEY pname (pname)
);

CREATE TABLE Races (
  rid INT NOT NULL PRIMARY KEY,
  r_str INT NOT NULL, r_dex INT NOT NULL, r_vit INT NOT NULL,
  r_ntl INT NOT NULL, r_wis INT NOT NULL,
  fire_max INT NOT NULL, cold_max INT NOT NULL, air_max INT NOT NULL,
  arcane_max INT NOT NULL, sword_max INT NOT NULL, axe_max INT NOT NULL,
  staff_max INT NOT NULL, mace_max INT NOT NULL, armor_max INT NOT NULL,
  fire_bonus INT NOT NULL, cold_bonus INT NOT NULL, air_bonus INT NOT NULL,
  arcane_bonus INT NOT NULL, sword_bonus INT NOT NULL, axe_bonus INT NOT NULL,
  staff_bonus INT NOT NULL, mace_bonus INT NOT NULL, armor_bonus INT NOT NULL
);

-- zexit/zshop/zshrine/zmage/zbank are coordinates packed as x*10+y (0 = none).
CREATE TABLE Zones (
  znum INT NOT NULL PRIMARY KEY,
  zone_p INT NOT NULL COMMENT 'zone this one is entered from',
  zone_x INT NOT NULL,
  zone_y INT NOT NULL,
  zlevel INT NOT NULL,
  zkoko INT NOT NULL COMMENT 'highest x/y in the zone',
  zexit INT NOT NULL,
  zshop INT NOT NULL,
  zshrine INT NOT NULL,
  zmage INT NOT NULL,
  zbank INT NOT NULL,
  max_wep INT NOT NULL,
  max_eq INT NOT NULL,
  max_spells INT NOT NULL,
  zmonsters INT NOT NULL,
  mlist INT NOT NULL COMMENT 'mlistN in lnames2.js',
  zbase_stats INT NOT NULL,
  zbase_eq INT NOT NULL,
  zbase_exp INT NOT NULL,
  zbase_gold INT NOT NULL,
  tbfactor DECIMAL(4,2) NOT NULL COMMENT 'gold multiplier for turn based players',
  max_gem INT NOT NULL COMMENT 'see incz/battle/gem.inc',
  zhunt INT NOT NULL DEFAULT 0,
  isqzone INT NOT NULL COMMENT 'quest layer, 0 = no quests; layers must be contiguous',
  minqlvl INT NOT NULL,
  qincrement INT NOT NULL,
  qrange INT NOT NULL,
  expFactor DECIMAL(6,2) NOT NULL,
  goldFactor DECIMAL(6,2) NOT NULL,
  KEY entrance (zone_p, zone_x, zone_y)
);

CREATE TABLE Names (
  Nnum INT NOT NULL PRIMARY KEY,
  Nname VARCHAR(40) NOT NULL,
  KEY Nname (Nname)
);

CREATE TABLE Quests (
  qmon INT NOT NULL,
  qmlist INT NOT NULL,
  qzone INT NOT NULL,
  qexp BIGINT NOT NULL,
  qgold BIGINT NOT NULL,
  qitem INT NOT NULL,
  qstatus INT NOT NULL DEFAULT 0 COMMENT 'Id of the player who completed it',
  qnum INT NOT NULL PRIMARY KEY,
  qlevel INT NOT NULL,
  qlife INT NOT NULL DEFAULT 0,
  qminlvl INT NOT NULL
);

CREATE TABLE Hunts (
  bzone INT NOT NULL PRIMARY KEY,
  bname VARCHAR(40) NOT NULL,
  health BIGINT NOT NULL,
  eq INT NOT NULL COMMENT 'item code of the reward'
);

CREATE TABLE Housing (
  hint INT NOT NULL,
  hint2 INT NULL,
  pname VARCHAR(20) NOT NULL,
  pname2 VARCHAR(20) NOT NULL DEFAULT '',
  h_loc INT NOT NULL PRIMARY KEY,
  h1 INT NOT NULL DEFAULT 0,
  h2 INT NOT NULL DEFAULT 0,
  h3 INT NOT NULL DEFAULT 0,
  h4 INT NOT NULL DEFAULT 0,
  h5 INT NOT NULL DEFAULT 0,
  h6 INT NOT NULL DEFAULT 0,
  h7 INT NOT NULL DEFAULT 0,
  h8 INT NOT NULL DEFAULT 0,
  h9 INT NOT NULL DEFAULT 0,
  h10 INT NOT NULL DEFAULT 0,
  h11 INT NOT NULL DEFAULT 0,
  h12 INT NOT NULL DEFAULT 0,
  h13 INT NOT NULL DEFAULT 0,
  h14 INT NOT NULL DEFAULT 0,
  h15 INT NOT NULL DEFAULT 0,
  h16 INT NOT NULL DEFAULT 0,
  h17 INT NOT NULL DEFAULT 0,
  h18 INT NOT NULL DEFAULT 0,
  h19 INT NOT NULL DEFAULT 0,
  h20 INT NOT NULL DEFAULT 0,
  h21 INT NOT NULL DEFAULT 0,
  h22 INT NOT NULL DEFAULT 0,
  h23 INT NOT NULL DEFAULT 0,
  h24 INT NOT NULL DEFAULT 0,
  h25 INT NOT NULL DEFAULT 0,
  h26 INT NOT NULL DEFAULT 0,
  h27 INT NOT NULL DEFAULT 0,
  h28 INT NOT NULL DEFAULT 0,
  h29 INT NOT NULL DEFAULT 0,
  h30 INT NOT NULL DEFAULT 0,
  h31 INT NOT NULL DEFAULT 0,
  h32 INT NOT NULL DEFAULT 0,
  h33 INT NOT NULL DEFAULT 0,
  h34 INT NOT NULL DEFAULT 0,
  h35 INT NOT NULL DEFAULT 0,
  h36 INT NOT NULL DEFAULT 0,
  h37 INT NOT NULL DEFAULT 0,
  h38 INT NOT NULL DEFAULT 0,
  h39 INT NOT NULL DEFAULT 0,
  h40 INT NOT NULL DEFAULT 0,
  h41 INT NOT NULL DEFAULT 0,
  h42 INT NOT NULL DEFAULT 0,
  h43 INT NOT NULL DEFAULT 0,
  h44 INT NOT NULL DEFAULT 0,
  h45 INT NOT NULL DEFAULT 0,
  h46 INT NOT NULL DEFAULT 0,
  h47 INT NOT NULL DEFAULT 0,
  h48 INT NOT NULL DEFAULT 0,
  h49 INT NOT NULL DEFAULT 0,
  h50 INT NOT NULL DEFAULT 0,
  h_status INT NOT NULL DEFAULT 0,
  h_desc VARCHAR(100) NOT NULL DEFAULT '',
  h_flag VARCHAR(100) NOT NULL DEFAULT ''
);

-- Chat types below 200 are reserved for races and mods, so clan ids start above it.
CREATE TABLE Clans (
  cid INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cname VARCHAR(30) NOT NULL,
  cint INT NOT NULL,
  cint2 INT NULL,
  cleader VARCHAR(20) NOT NULL DEFAULT '',
  cleader2 VARCHAR(20) NOT NULL DEFAULT '',
  cpower INT NOT NULL DEFAULT 0,
  cbonus INT NOT NULL DEFAULT 0,
  cduels INT NOT NULL DEFAULT 0,
  cturn INT NOT NULL DEFAULT 0
);

CREATE TABLE Kingdoms (
  kd_loc INT NOT NULL PRIMARY KEY,
  kd_clan INT NOT NULL,
  kd_desc VARCHAR(100) NOT NULL DEFAULT '',
  kd_flag VARCHAR(100) NOT NULL DEFAULT '',
  kd_def INT NOT NULL DEFAULT 0,
  kd_mine INT NOT NULL DEFAULT 0,
  kd_misc INT NOT NULL DEFAULT 0,
  kd_gold BIGINT NOT NULL DEFAULT 0,
  kd_tax INT NOT NULL DEFAULT 1,
  spare1 INT NOT NULL DEFAULT 0,
  kd_health BIGINT NOT NULL DEFAULT 10000000,
  KEY kd_clan (kd_clan)
);

CREATE TABLE Messages (
  pto INT NOT NULL,
  pfrom VARCHAR(60) NOT NULL,
  msgtxt TEXT NOT NULL,
  msgtype INT NOT NULL,
  msgwhen DATETIME NOT NULL,
  KEY pto (pto)
);

CREATE TABLE Market (
  tid INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  tto INT NOT NULL,
  tfrom INT NOT NULL,
  titem INT NOT NULL,
  tprice BIGINT NOT NULL,
  KEY tto (tto), KEY tfrom (tfrom)
);

CREATE TABLE Transfers (
  tfrom VARCHAR(20) NOT NULL,
  tto VARCHAR(20) NOT NULL,
  titem BIGINT NOT NULL,
  twhen DATETIME NOT NULL,
  ttype INT NOT NULL
);

CREATE TABLE Modactions (
  mfrom VARCHAR(60) NOT NULL,
  mtarget VARCHAR(60) NOT NULL,
  maction VARCHAR(255) NOT NULL,
  mwhen DATETIME NOT NULL
);

CREATE TABLE Ipban (
  banned_ip VARCHAR(45) NOT NULL,
  ban_time DATETIME NOT NULL,
  name VARCHAR(60) NOT NULL,
  KEY banned_ip (banned_ip)
);

CREATE TABLE Login (
  name VARCHAR(20) NOT NULL,
  log_time DATETIME NOT NULL
);

CREATE TABLE Reservation (
  Name VARCHAR(20) NOT NULL,
  Password VARCHAR(255) NOT NULL,
  Login VARCHAR(20) NOT NULL,
  Channels INT NOT NULL DEFAULT 0
);

CREATE TABLE Buddy (
  Id INT NOT NULL,
  BuddyId INT NOT NULL,
  Status INT NOT NULL DEFAULT 0,
  Ts DATETIME NOT NULL,
  KEY Id (Id), KEY BuddyId (BuddyId)
);

CREATE TABLE Wedding (
  pId1 INT NOT NULL,
  pId2 INT NOT NULL,
  Status INT NOT NULL DEFAULT 0,
  Ts DATETIME NOT NULL,
  KEY pId1 (pId1), KEY pId2 (pId2)
);

CREATE TABLE PKLog (
  Id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  PlayerId INT NOT NULL,
  KilledId INT NOT NULL,
  TS DATETIME NOT NULL,
  KEY pair (PlayerId, KilledId)
);

CREATE TABLE PKTag (
  Id INT NOT NULL PRIMARY KEY,
  pktag VARCHAR(255) NOT NULL
);

CREATE TABLE Fame (
  Id INT NOT NULL PRIMARY KEY,
  Name VARCHAR(20) NOT NULL,
  Fame BIGINT NOT NULL,
  Lvl INT NOT NULL
);

CREATE TABLE Funds (
  fundnimi VARCHAR(20) NOT NULL PRIMARY KEY,
  fundexp BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE db_stats (
  stat_name VARCHAR(20) NOT NULL PRIMARY KEY,
  stat_value INT NOT NULL DEFAULT 0,
  date_modified DATETIME NOT NULL
);

CREATE TABLE chat1 (
  msgnum INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  msgname VARCHAR(60) NOT NULL DEFAULT '',
  msgtxt TEXT NOT NULL,
  msgtype INT NOT NULL DEFAULT 0
);

CREATE TABLE chat2 (
  msgnum INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  msgname VARCHAR(60) NOT NULL DEFAULT '',
  msgtxt TEXT NOT NULL,
  msgtype INT NOT NULL DEFAULT 0
);

CREATE TABLE chat3 (
  msgnum INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  msgname VARCHAR(60) NOT NULL DEFAULT '',
  msgtxt TEXT NOT NULL,
  msgtype INT NOT NULL DEFAULT 0
);

CREATE TABLE chat4 (
  msgnum INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  msgname VARCHAR(60) NOT NULL DEFAULT '',
  msgtxt TEXT NOT NULL,
  msgtype INT NOT NULL DEFAULT 0
);

-- Not in the original. incz/upgrade.php creates these on older databases.
CREATE TABLE Sessions (
  token CHAR(64) NOT NULL PRIMARY KEY COMMENT 'sha256 of what the browser has',
  Id INT NOT NULL,
  seen INT NOT NULL,
  KEY Id (Id)
);

CREATE TABLE MailTokens (
  token CHAR(64) NOT NULL PRIMARY KEY COMMENT 'sha256 of what was emailed',
  Id INT NOT NULL,
  kind VARCHAR(10) NOT NULL,
  expires INT NOT NULL,
  KEY Id (Id)
);

CREATE TABLE LoginFail (
  Id INT NOT NULL,
  ip VARCHAR(45) NOT NULL,
  failed INT NOT NULL,
  KEY ip (ip)
);
