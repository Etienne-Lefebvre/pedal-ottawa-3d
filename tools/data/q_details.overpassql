[out:json][timeout:180];
(
  nwr["tourism"~"^(artwork|information|viewpoint)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["historic"~"^(memorial|monument|cannon|boundary_stone|wayside_cross|aircraft|ship|tank)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["man_made"~"^(flagpole|planter|water_tower|chimney|mast|tower|obelisk|cross|clock|kiln)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["amenity"~"^(fountain|fuel|clock|post_box|telephone|charging_station|bbq|shelter|toilets|bicycle_rental)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["emergency"="fire_hydrant"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["traffic_calming"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["playground"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["leisure"~"^(outdoor_seating|firepit|bandstand|swimming_pool|marina|slipway|fitness_station|dog_park|bleachers)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["barrier"~"^(planter|gate|lift_gate|jersey_barrier|cycle_barrier|block|chain|swing_gate|height_restrictor)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["natural"~"^(rock|stone|beach|cliff|bare_rock|flowerbed)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["landuse"="flowerbed"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["railway"~"^(level_crossing|crossing|buffer_stop|signal|platform)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["advertising"](45.4114,-75.7058,45.4332,-75.6798);
);
out geom;
