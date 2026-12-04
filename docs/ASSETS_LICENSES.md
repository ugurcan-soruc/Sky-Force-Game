# Asset lisansları

Oyuna eklenen her dış asset için bir satır eklenir. Atıf gerektirenler, örneğin Meshy'nin ücretsiz planı (CC BY 4.0), oyundaki "Emeği Geçenler" ekranında da gösterilecek (M7).

| Asset | Dosya | Kaynak / araç | Lisans | Atıf |
|---|---|---|---|---|
| Chakra Petch | npm `@fontsource/chakra-petch` | Cadson Demak | SIL OFL 1.1 | Gerekmez |
| Rajdhani | npm `@fontsource/rajdhani` | Indian Type Foundry | SIL OFL 1.1 | Gerekmez |
| Stylized Nature MegaKit (Standard): CommonTree 1–5, Pine 1–5, Bush_Common(_Flowers), Rock_Medium 1–3 + dokuları | `apps/client/public/models/nature/` (ham zip: `assets/raw/quaternius_nature/`) | Quaternius, [itch.io](https://quaternius.itch.io/stylized-nature-megakit), indirildi 2026-12-02 | CC0 1.0 | Gerekmez (Emeği Geçenler'de anılacak) |
| Share Tech Mono | npm `@fontsource/share-tech-mono` | Carrois Apostrophe | SIL OFL 1.1 | Gerekmez |

**Kodla üretilenler:** Uçak, düşman ve dekor yer tutucuları ile partikül, bulut ve gölge dokuları projede üretilir. Dış lisansları yok.

## Zemin dekoru modelleri (Sketchfab vb. indirmeler; lisans yayın öncesi kontrol edilecek)

`assets/raw/` içindeki ham dosyalar oyundaki model adıyla yeniden adlandırıldı. İndirilen orijinal dosya adları:

| Model | İndirilen dosya |
|---|---|
| tb2 | tb2.glb |
| swarm_drone | swarm_drone.glb (2026-12-03, kaynak kullanıcıdan sorulacak) |
| tb3 | tb3.glb (2026-12-03, kaynak kullanıcıdan sorulacak) |
| akinci | akinci.glb (2026-12-03, kaynak kullanıcıdan sorulacak) |
| kizilelma | kizilelma.glb (2026-12-03, kaynak kullanıcıdan sorulacak) |
| jet | fighter_jet.glb (2026-12-03, kaynak kullanıcıdan sorulacak) |
| gunboat | patrol-boat.glb (2026-12-03, kaynak kullanıcıdan sorulacak) |
| palm_1 | palm_tree_realistic.glb |
| bush_1 | green_bush.glb |
| bush_2 | photorealistic_bush.glb |
| tower_1 | windmill_game_ready.glb |
| tower_2 | medieval_tower.glb |
| fishingBoat_1 | boat.glb |
| fishingBoat_2 | fishing_boat.glb |
| cliff_1 | cliff_rock_boulder_field.glb |
| cliff_2 | rock_cliff__tiran_-_moana.glb |
| olive_2 | old_tree.glb |
| mosque_1 | chunakhola_-_mosque_city_of_bagerhat.glb |
| mosque_2 | mohamed_ali_mosque.glb |
| wreck_1 | small_wreck_boat.glb |
| pier_1 | low_poly_dock.glb (2026-12-04; eski tahta köprü `lp_slightly_damaged_wooden_bridge.glb` artık `wooden_bridge.glb`, ileride köprü olarak kullanılacak) |
| cliff_3 | rock_formation.glb |
| rock_1 | small_rock.glb |
| rescue_heli | rescue_heli.glb (2026-12-04, kullanıcının ürettiği model) |
| tank | tank.glb (eski adı enemy_tank.glb; 2026-12-04, kullanıcının ürettiği model) |
| corvette | corvette.glb (2026-12-04, kaynak kullanıcıdan sorulacak; 10,9 MB → 9 bin üçgen) |
| civilian | civilian.glb (2026-12-04): "people freepack" (rig-gltf) paketinden `casual_Male_G` + `greeting_waving` el sallama animasyonu birleştirildi. Kaynak/lisans kullanıcıdan sorulacak. Paketin geri kalanı, `survival_character.blend` (Blender yok, çevrilemedi) ve `collection_of_people` silindi. |
| house_5 | low_poly_portuguese_village_house_1.glb — [Low Poly Portuguese Village House 1](https://sketchfab.com/3d-models/28262619cb304134830b4ebeafdf090b), lexferreira89, CC BY 4.0 |
| house_6 | low_poly_portuguese_village_house_3.glb — [Low Poly Portuguese Village House 3](https://sketchfab.com/3d-models/994e1e752ac04d02a8918763fbaf3651), lexferreira89, CC BY 4.0 |
| house_7 | white_bungalow_low_poly_cities_collection.glb — [White Bungalow (Low Poly Cities Collection)](https://sketchfab.com/3d-models/674edaf209334105bd99c79ce415cdf3), Unknown Canadian, CC BY 4.0 |
| house_8 | low_poly_village_house_cute.glb — [Low poly Village House Cute](https://sketchfab.com/3d-models/53077dcdf6e24b94b743b0139692438f), packy films, CC BY 4.0 |
| tower_3 | windmill.glb (2026-12-04, Sketchfab; hangi değirmen olduğu kullanıcıdan sorulacak) |
| cypress_1 | cypress_tree.glb (2026-12-04, Sketchfab; büyük ihtimalle [Cypress tree](https://sketchfab.com/3d-models/249d8cb553a8469e9d645713f8e96ed1), ElectroNick, CC BY 4.0) |
| olive_3 | old_olive_tree.glb (2026-12-04, Sketchfab; büyük ihtimalle [Old olive tree](https://sketchfab.com/3d-models/6328df8a0f214143a880a72b86db2ab4), greg-l, CC BY 4.0) |

Zemin dokularının ham dosyaları da doku adıyla yeniden adlandırıldı (`assets/dokular.json`):

| Doku | İndirilen dosya |
|---|---|
| grass | realtime_grass.glb |
| sand | beach_sand_vletdha_2k_ue_mid.zip (Megascans Beach Sand) |
| pebbles | beach_sand_with_pebbles.glb (Megascans) |
