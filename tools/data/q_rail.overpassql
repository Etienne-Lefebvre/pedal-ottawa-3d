[out:json][timeout:180];
(
  nwr["railway"~"^(station|stop|halt|catenary_mast|switch|platform)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["public_transport"="stop_position"]["light_rail"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["power"="catenary_mast"](45.4114,-75.7058,45.4332,-75.6798);
  relation["route"~"^(light_rail|subway|train)$"](45.4114,-75.7058,45.4332,-75.6798);
);
out geom;
