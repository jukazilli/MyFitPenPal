import {neon} from '@neondatabase/serverless';
import {foodCatalog} from '../src/diet-food-catalog.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
  if(request.method!=='GET')return json({error:'method_not_allowed'},405);
  if(url.pathname==='/api/v1/health')return json({status:'ok',version:'0.1.0',sync:false});
  if(url.pathname==='/api/v1/catalog'){
    if(!env.DATABASE_URL)return json({catalog:foodCatalog,source:'bundled'});
    try{
      const sql=neon(env.DATABASE_URL);
      const catalog=await sql`SELECT source_code,name,category,preparation,energy_kcal,protein_g,carbs_g,fat_g,source FROM food_catalog ORDER BY name LIMIT 1000`;
      return json({catalog,source:'neon'});
    }catch{return json({error:'catalog_unavailable'},503)}
  }
  if(url.pathname.startsWith('/api/v1/me'))return json({error:'authentication_required'},401);
  return json({error:'not_found'},404);
 }
};
