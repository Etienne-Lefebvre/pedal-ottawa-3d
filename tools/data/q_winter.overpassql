[out:json][timeout:60];
(
  nwr["seasonal"~"winter"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["piste:type"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["ice_skating"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["sport"~"ice_skating"](45.4114,-75.7058,45.4332,-75.6798);
);
out geom;
