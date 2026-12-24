[out:json][timeout:120];
(
  nwr["highway"~"^(street_lamp|bus_stop|stop)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["amenity"~"^(bench|bicycle_parking|waste_basket)$"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["barrier"="bollard"](45.4114,-75.7058,45.4332,-75.6798);
);
out center;
