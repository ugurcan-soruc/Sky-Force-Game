"""Oyuncu uçaklarını ve düşmanları kurar, assets/raw/ altına GLB olarak aktarır.
Blender içinden: import export_ucaklar; export_ucaklar.run(['tb2', 'jet'])
Sonra repo kökünde: npm run model -- <ad> assets/raw/<ad>_blender.glb [boy]"""
import importlib
import os

import lib

RAW = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'raw'))
# oyundaki ad → modeli kuran betik (tools/blender/<betik>.py; build() ve NAME sağlar)
MODELS = (
    ('tb2', 'tb2'),
    ('tb3', 'tb3'),
    ('akinci', 'akinci'),
    ('kizilelma', 'kizilelma'),
    # Kızılelma özel yeteneği: K2 kamikaze İHA (dost mühimmat)
    ('k2', 'k2'),
    # İHA özel yeteneklerinin mühimmatları (dost): TB2 MAM-L, TB3 İHA-122, AKINCI TOLUN-P + İHA-300,
    # KIZILELMA GÖKDOĞAN + TEBER-82
    ('mam_l', 'muhimmat_mam_l'),
    ('iha122', 'muhimmat_iha122'),
    ('tolun', 'muhimmat_tolun'),
    ('iha300', 'muhimmat_iha300'),
    ('gokdogan', 'muhimmat_gokdogan'),
    ('teber', 'muhimmat_teber'),
    ('swarm_drone', 'dusman_suru'),
    ('jet', 'dusman_jet'),
    ('helicopter', 'dusman_heli'),
    ('gunboat', 'dusman_hucumbot'),
    ('corvette', 'dusman_korvet'),
    ('patrol_boat', 'dusman_devriye'),
    ('frigate', 'dusman_firkateyn'),
    ('destroyer', 'dusman_muhrip'),
    ('gunship', 'dusman_gunship'),
    ('bomber', 'dusman_bomber'),
    ('bomber_heavy', 'dusman_agir_bombaci'),
    ('siege_tank', 'dusman_kusatma_tank'),
    ('tank', 'dusman_tank'),
    # Bölüm 2 "Takımada"
    ('dart_drone', 'dusman_ok'),
    ('interceptor', 'dusman_onleyici'),
    ('tiltrotor', 'dusman_tiltrotor'),
    ('torpedo_boat', 'dusman_torpido'),
    ('submarine', 'dusman_denizalti'),
    ('sam_site', 'dusman_sam'),
    ('sub_boss', 'dusman_amiral'),
    # kara hedefleri (roketatar, uçaksavar, sığınak, radar, yakıt deposu)
    ('rocket_truck', 'dusman_roketatar'),
    ('aa_gun', 'dusman_ucaksavar'),
    ('bunker', 'dusman_siginak'),
    ('radar', 'dusman_radar'),
    ('depot', 'dusman_depo'),
    # dev: Bölüm 1-3 ek düşmanları (docs/GORSEL_TASARIM.md §4)
    ('apc', 'dusman_zirhli'),
    ('artillery', 'dusman_topcu'),
    ('sea_mine', 'dusman_mayin'),
    ('spore_relay', 'dusman_role'),
    ('hive_carrier', 'dusman_tasiyici'),
    ('walker_fortress', 'dusman_kale'),
    # Bölüm 3 "Bozkır"
    ('spark_drone', 'dusman_kivilcim'),
    ('old_fighter', 'dusman_emekli_avci'),
    ('crop_duster', 'dusman_ilaclama'),
    ('spaa', 'dusman_zirhli_ucaksavar'),
    ('pylon', 'dusman_direk'),
    ('transformer', 'dusman_trafo'),
    ('heavy_lifter', 'dusman_yuk_heli'),
    ('harvester', 'dusman_bicer'),
    ('howitzer_base', 'dusman_topcu_batarya'),
    ('substation', 'dusman_trafo_kale'),
    ('ace_fighter', 'dusman_kirlangic'),
    # Bölüm 4 "Orman-Dağ" (ortak parçalar: b4_ortak.py)
    ('leaf_drone', 'dusman_yaprak'),
    ('fire_plane', 'dusman_yangin'),
    ('cable_cabin', 'dusman_teleferik'),
    ('logging_truck', 'dusman_tomruk'),
    ('excavator', 'dusman_ekskavator'),
    ('tunnel_gun', 'dusman_tunel_topu'),
    ('turbine_house', 'dusman_turbin'),
    ('tunnel_borer', 'dusman_tunel_delici'),
    ('water_bomber', 'dusman_su_bombaci'),
    ('feller', 'dusman_orman_bicer'),
    ('cable_station', 'dusman_teleferik_istasyon'),
    ('dam_keeper', 'dusman_baraj'),
    # zemin dekoru: 'betik:varyant' (betikte build(varyant); kök adı NAME_varyant)
    ('olive_1', 'dekor_zeytin:1'), ('olive_2', 'dekor_zeytin:2'), ('olive_3', 'dekor_zeytin:3'),
    ('cypress_1', 'dekor_servi:1'), ('cypress_2', 'dekor_servi:2'),
    ('palm_1', 'dekor_palmiye:1'), ('palm_2', 'dekor_palmiye:2'),
    ('bush_1', 'dekor_cali:1'), ('bush_2', 'dekor_cali:2'), ('bush_3', 'dekor_cali:3'),
    ('rock_1', 'dekor_kaya:1'), ('rock_2', 'dekor_kaya:2'), ('rock_3', 'dekor_kaya:3'),
    ('cliff_1', 'dekor_ucurum:1'), ('cliff_2', 'dekor_ucurum:2'), ('cliff_3', 'dekor_ucurum:3'),
    # yapı ve tekne dekoru
    ('house_1', 'dekor_ev:1'), ('house_2', 'dekor_ev:2'), ('house_3', 'dekor_ev:3'),
    ('houseDome_1', 'dekor_kubbeli:1'), ('houseDome_2', 'dekor_kubbeli:2'),
    ('mosque_1', 'dekor_cami:1'), ('mosque_2', 'dekor_cami:2'),
    ('tower_1', 'dekor_kule:1'), ('tower_2', 'dekor_kule:2'),
    ('pier_1', 'dekor_iskele:1'), ('pier_2', 'dekor_iskele:2'),
    ('fishingBoat_1', 'dekor_balikci:1'), ('fishingBoat_2', 'dekor_balikci:2'),
    ('wreck_1', 'dekor_enkaz:1'),
    # düşman üssü yapıları (hangar, çevre duvarı, helikopter pisti, beton döşeme)
    ('hangar_1', 'dekor_us:1'), ('baseWall_1', 'dekor_us:2'), ('helipad_1', 'dekor_us:3'), ('baseTile_1', 'dekor_us:4'),
    # bozkır yer işaretleri: peri bacaları, kervansaray
    ('chimney_1', 'dekor_peri:1'), ('chimney_2', 'dekor_peri:2'), ('chimney_3', 'dekor_peri:3'),
    ('caravanserai_1', 'dekor_kervan:1'),
    # gerçek yer haritaları: Kızılırmak taş köprü ve kavak, Kapadokya balonu, Bozcaada türbin/fener/kale
    ('bridge_arch_1', 'dekor_kopru:1'),
    ('poplar_1', 'dekor_kavak:1'), ('poplar_2', 'dekor_kavak:2'),
    ('balloon_1', 'dekor_balon:1'), ('balloon_2', 'dekor_balon:2'), ('balloon_3', 'dekor_balon:3'),
    ('wind_turbine_1', 'dekor_turbin:1'),
    ('lighthouse_1', 'dekor_fener:1'),
    ('castle_1', 'dekor_kale_bozcaada:1'),
    # bozkır bitkileri (İç Anadolu)
    ('willow_1', 'dekor_bozkir:1'), ('willow_2', 'dekor_bozkir:2'), ('willow_3', 'dekor_bozkir:3'),
    ('oleaster_1', 'dekor_bozkir:4'), ('oleaster_2', 'dekor_bozkir:5'), ('oleaster_3', 'dekor_bozkir:6'),
    ('oak_1', 'dekor_bozkir:7'), ('oak_2', 'dekor_bozkir:8'), ('oak_3', 'dekor_bozkir:9'),
    ('juniper_1', 'dekor_bozkir:10'), ('juniper_2', 'dekor_bozkir:11'), ('juniper_3', 'dekor_bozkir:12'),
    ('fruitTree_1', 'dekor_bozkir:13'), ('fruitTree_2', 'dekor_bozkir:14'),
    ('tamarisk_1', 'dekor_bozkir:15'), ('tamarisk_2', 'dekor_bozkir:16'), ('tamarisk_3', 'dekor_bozkir:17'),
    ('steppeShrub_1', 'dekor_bozkir:18'), ('steppeShrub_2', 'dekor_bozkir:19'), ('steppeShrub_3', 'dekor_bozkir:20'),
    # üs çevresi: bölgeye göre yıkık bina ve düşman karakolu (dekor_cevre.py)
    ('ruinCoast_1', 'dekor_cevre:1'),
    ('ruinCoast_2', 'dekor_cevre:2'),
    ('outpostCoast_1', 'dekor_cevre:3'),
    ('ruinIslands_1', 'dekor_cevre:4'),
    ('ruinIslands_2', 'dekor_cevre:5'),
    ('outpostIslands_1', 'dekor_cevre:6'),
    ('ruinSteppe_1', 'dekor_cevre:7'),
    ('ruinSteppe_2', 'dekor_cevre:8'),
    ('outpostSteppe_1', 'dekor_cevre:9'),
    ('ruinForest_1', 'dekor_cevre:10'),
    ('ruinForest_2', 'dekor_cevre:11'),
    ('outpostForest_1', 'dekor_cevre:12'),
    # Bölüm 4 Karadeniz: ağaçlar, ormangülü ve yer yapıları (dekor_karadeniz.py)
    ('spruce_1', 'dekor_karadeniz:1'),
    ('spruce_2', 'dekor_karadeniz:2'),
    ('spruce_3', 'dekor_karadeniz:3'),
    ('beech_1', 'dekor_karadeniz:4'),
    ('beech_2', 'dekor_karadeniz:5'),
    ('beech_3', 'dekor_karadeniz:6'),
    ('alder_1', 'dekor_karadeniz:7'),
    ('alder_2', 'dekor_karadeniz:8'),
    ('hazel_1', 'dekor_karadeniz:9'),
    ('hazel_2', 'dekor_karadeniz:10'),
    ('rhododendron_1', 'dekor_karadeniz:11'),
    ('rhododendron_2', 'dekor_karadeniz:12'),
    ('yayla_house_1', 'dekor_karadeniz:13'),
    ('yayla_house_2', 'dekor_karadeniz:14'),
    ('serender_1', 'dekor_karadeniz:15'),
    ('monastery_1', 'dekor_karadeniz:16'),
    ('dam_wall_1', 'dekor_karadeniz:17'),
    ('cable_pylon_1', 'dekor_karadeniz:18'),
    ('mine_tower_1', 'dekor_karadeniz:19'),
    ('tea_factory_1', 'dekor_karadeniz:20'),
    # Bölüm 4 gerçek yer işaretleri (dekor_karadeniz_yer.py)
    ('mine_adit_1', 'dekor_karadeniz_yer:1'),
    ('coal_cart_1', 'dekor_karadeniz_yer:2'),
    ('coal_pier_1', 'dekor_karadeniz_yer:3'),
    ('tea_hill_1', 'dekor_karadeniz_yer:4'),
    ('tea_hill_2', 'dekor_karadeniz_yer:5'),
    ('tea_harvest_1', 'dekor_karadeniz_yer:6'),
    ('tea_harvest_2', 'dekor_karadeniz_yer:7'),
    ('tea_cableway_1', 'dekor_karadeniz_yer:8'),
    ('tunnel_portal_1', 'dekor_karadeniz_yer:9'),
    ('viaduct_1', 'dekor_karadeniz_yer:10'),
    ('hazel_harvest_1', 'dekor_karadeniz_yer:11'),
    ('paraglider_1', 'dekor_karadeniz_yer:12'),
    ('paraglider_2', 'dekor_karadeniz_yer:13'),
    ('paraglider_3', 'dekor_karadeniz_yer:14'),
    ('twin_mosque_1', 'dekor_karadeniz_yer:15'),
    ('lake_pier_1', 'dekor_karadeniz_yer:16'),
    ('aqueduct_1', 'dekor_karadeniz_yer:17'),
    ('log_pile_1', 'dekor_karadeniz_yer:18'),
    ('fire_tower_1', 'dekor_karadeniz_yer:19'),
    ('switchyard_1', 'dekor_karadeniz_yer:20'),
    ('dam_rockfill_1', 'dekor_karadeniz_yer:21'),
    ('dam_arch_1', 'dekor_karadeniz_yer:22'),
    ('cable_wreck_1', 'dekor_karadeniz_yer:23'),
    ('yayla_herd_1', 'dekor_karadeniz_yer:24'),
    ('tunnel_ridge_1', 'dekor_karadeniz_yer:25'),
    ('tunnel_ridge_2', 'dekor_karadeniz_yer:26'),
    ('tunnel_ridge_end_1', 'dekor_karadeniz_yer:28'),
    ('road_cut_1', 'dekor_karadeniz_yer:27'),
)


# True ise düşman modellerine doku pişirilir (pisir.py; build_all.py --bake)
BAKE = False


def module(name):
    """Oyun adına karşılık gelen betiği (yeniden) yükler; betik yoksa None. 'betik:varyant' girişleri için
    build() varyantı bağlanmış, NAME kök adına eşitlenmiş bir sarmalayıcı döner."""
    modname, _, variant = dict(MODELS)[name].partition(':')
    try:
        mod = importlib.reload(importlib.import_module(modname))
    except ModuleNotFoundError as e:
        if e.name != modname:
            raise
        return None
    if variant:
        import types
        return types.SimpleNamespace(NAME=f'{mod.NAME}_{variant}', build=lambda: mod.build(int(variant)))
    return mod


def run(names=None):
    importlib.reload(lib)
    os.makedirs(RAW, exist_ok=True)
    out = {}
    for name, _ in MODELS:
        if names and name not in names:
            continue
        mod = module(name)
        if mod is None:
            if names:
                raise RuntimeError(f'{name}: betik yok ({dict(MODELS)[name]}.py)')
            continue
        info = mod.build()
        rt = lib.bpy.data.objects[mod.NAME]
        if BAKE:
            import pisir
            if pisir.wants(name):
                pisir.bake(rt, name)
        path = lib.export(rt, os.path.join(RAW, f'{name}_blender.glb'))
        out[name] = {**info, 'file': path, 'kb': round(os.path.getsize(path) / 1024)}
    return out
