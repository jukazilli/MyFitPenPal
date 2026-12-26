BEGIN;
INSERT INTO food_catalog(source_code,name,category,preparation,energy_kcal,protein_g,carbs_g,fat_g,source)
VALUES
  ('602','Tapioca, sem manteiga, sem recheio','Cereais e pães','prepared',289,0.36,71.9,0,'TBCA BRC0906B'),
  ('603','Leite, de vaca, integral, fluido (UHT)','Leites e derivados','packaged',65,2.35,7.16,3.04,'TBCA BRC0044G'),
  ('604','Leite, de vaca, desnatado, fluido (UHT)','Leites e derivados','packaged',38,2.98,5.95,0.36,'TBCA BRC0070G')
ON CONFLICT(source_code) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  preparation = EXCLUDED.preparation,
  energy_kcal = EXCLUDED.energy_kcal,
  protein_g = EXCLUDED.protein_g,
  carbs_g = EXCLUDED.carbs_g,
  fat_g = EXCLUDED.fat_g,
  source = EXCLUDED.source;
COMMIT;
