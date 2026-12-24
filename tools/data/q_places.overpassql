[out:json][timeout:120];
(
  way["amenity"="parking"](45.4114,-75.7058,45.4332,-75.6798);
  relation["amenity"="parking"](45.4114,-75.7058,45.4332,-75.6798);
  way["landuse"~"^(residential|commercial|retail|institutional|construction|brownfield|industrial|railway|education|religious)$"](45.4114,-75.7058,45.4332,-75.6798);
  relation["landuse"~"^(residential|commercial|retail|institutional|construction|brownfield|education)$"](45.4114,-75.7058,45.4332,-75.6798);
  way["amenity"~"^(university|school|college|place_of_worship)$"](45.4114,-75.7058,45.4332,-75.6798);
  node["place"~"^(suburb|neighbourhood|quarter|borough|locality|square)$"](45.40,-75.72,45.445,-75.665);
);
out geom;
