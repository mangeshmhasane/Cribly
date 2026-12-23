/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const crypto = require('node:crypto');
const src = fs.readFileSync('src/server/auth/password.ts','utf8');
const salt = src.match(/const PASSWORD_SALT = "([^"]+)"/)[1];
const hash = crypto.createHash('sha256').update(salt+':'+process.env.CRIBLY_FIXTURE_PASSWORD).digest('hex');
const trace = file => fs.appendFileSync(process.env.CRIBLY_FIXTURE_TRACE, file+'\n');
const tables = new Map();
globalThis.prisma = new Proxy({}, {get(_,model) {
  if(model==='$transaction') return async v=>typeof v==='function'?v(globalThis.prisma):Promise.all(v);
  if(!tables.has(model)) tables.set(model,new Proxy({}, {get(_,method) {
    return async (q={})=>{
      trace(String(model) + "." + String(method));
      if(model==='property' && method==='findFirst') return {id:'fixture',ownerId:'owner-B',title:'Synthetic property',slug:'fixture',description:'Example',propertyType:'PG',genderAllowed:'ANY',status:'APPROVED',city:'Hyderabad',locality:'Test',address:'Test',availableBeds:1,isVerified:true,owner:{plan:'FREE',planExpiresAt:null,whatsappLeadAccess:false},images:[],roomTypes:[],amenities:[],rules:[]};
      if(method==='findUnique' && ['user','adminUser','ownerProfile'].includes(model)) {
        const w=q.where||{};
        if (model === 'user' && w.phone) return null;
        const account=String(w.id||w.email||w.phone||'').match(/(?:-A$|^a@|1$)/i)?'A':'B';
        const role=model==='adminUser'?'admin':model==='ownerProfile'?'owner':'user';
        if(w.id) trace(role+' '+account);
        return {id:role+'-'+account, role:model==='adminUser'?'SUPER_ADMIN':'OWNER',
          status:'ACTIVE',name:'Fixture '+account,phone:'900000000'+(account==='A'?'1':'0'),createdAt:new Date(),
          passwordHash:hash,ownerProfile:{id:'owner-'+account},displayName:'Fixture '+account,
          verificationStatus:'VERIFIED',plan:'FREE'};
      }
      if(method==='count') return 0;
      if(method==='aggregate') return {_sum:{finalAmount:0}};
      if(method==='findMany'||method==='groupBy') return [];
      if(method==='update'||method==='create'||method==='upsert') return {id:'fixture',createdAt:new Date()};
      if(method==='findFirst'||method==='findUnique') return null;
      if(method==='createMany') return {count:0};
      return {};
    };
  }}));
  return tables.get(model);
}});
