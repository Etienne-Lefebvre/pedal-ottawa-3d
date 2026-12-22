[out:json][timeout:120];
(
  nwr["shop"](45.4114,-75.7058,45.4332,-75.6798);
  nwr["amenity"~"^(restaurant|cafe|fast_food|bar|pub|nightclub|ice_cream|pharmacy|bank|post_office|cinema)$"](45.4114,-75.7058,45.4332,-75.6798);
);
out tags center;
