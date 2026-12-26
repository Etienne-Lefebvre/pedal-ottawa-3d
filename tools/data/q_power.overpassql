[out:json][timeout:180];
(
  node["power"~"^(pole|tower|portal)$"](45.4114,-75.7058,45.4332,-75.6798);
  way["power"~"^(line|minor_line)$"](45.4114,-75.7058,45.4332,-75.6798);
);
out body geom;
