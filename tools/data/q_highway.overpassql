[out:json][timeout:240][bbox:45.30,-75.80,45.50,-75.60];
(
  way["highway"~"^motorway(_link)?$"]->.m;
  node(w.m)["highway"];
  node(w.m)["traffic_sign"];
  way["barrier"~"^(wall|jersey_barrier|guard_rail|retaining_wall|city_wall)$"];
  way["wall"];
  way["embankment"];
  way["man_made"~"^(embankment|gantry|bridge)$"];
  node["man_made"~"^(gantry|street_cabinet)$"](around.m:40);
  node["highway"="street_lamp"](around.m:45);
  way["bridge:support"];
  node["bridge:support"];
);
out body geom;
