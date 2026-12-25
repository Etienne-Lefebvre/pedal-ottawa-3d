[out:json][timeout:180];
(
  way["barrier"](45.4114,-75.7058,45.4332,-75.6798);
  node["barrier"](45.4114,-75.7058,45.4332,-75.6798);
  way["natural"~"^(tree_row|shrubbery|cliff|bank|beach|sand|bare_rock)$"](45.4114,-75.7058,45.4332,-75.6798);
  way["man_made"~"^(embankment|pier|quay|retaining_wall)$"](45.4114,-75.7058,45.4332,-75.6798);
  node["highway"~"^(crossing|give_way|traffic_signals)$"](45.4114,-75.7058,45.4332,-75.6798);
  node["cycleway"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["amenity"~"^(bicycle_repair_station|bicycle_rental|drinking_water|toilets|shelter|compressed_air)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["tourism"~"^(information|viewpoint|picnic_site|artwork)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["leisure"="picnic_table"](45.4114,-75.7058,45.4332,-75.6798);
  node["traffic_sign"](45.4114,-75.7058,45.4332,-75.6798);
  node["man_made"="monitoring_station"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["traffic_calming"](45.4114,-75.7058,45.4332,-75.6798);
  relation["route"="bicycle"](45.4114,-75.7058,45.4332,-75.6798);
);
out geom;
