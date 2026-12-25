import {foodCatalog} from '../src/diet-food-catalog.mjs';
const sql=value=>"'"+String(value).replaceAll("'","''")+"'";
console.log('BEGIN;');
for(const f of foodCatalog){
 const ref=f.id===601?'TBCA BRC0065J':'TACO 4ª ed. nº '+f.id;
 const fields=[f.id,f.name,f.category,f.preparation].map(sql);
 const values=[f.energy_kcal,f.protein_g,f.carbs_g,f.fat_g];
 console.log('INSERT INTO food_catalog(source_code,name,category,preparation,energy_kcal,protein_g,carbs_g,fat_g,source) VALUES ('+[...fields,...values,sql(ref)].join(',')+') ON CONFLICT(source_code) DO UPDATE SET name=EXCLUDED.name,category=EXCLUDED.category,preparation=EXCLUDED.preparation,energy_kcal=EXCLUDED.energy_kcal,protein_g=EXCLUDED.protein_g,carbs_g=EXCLUDED.carbs_g,fat_g=EXCLUDED.fat_g,source=EXCLUDED.source;');
}
console.log('COMMIT;');
