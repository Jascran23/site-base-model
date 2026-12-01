import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db/pool.js';
import { logger } from './logger.js';

const BATCH_SIZE=1000;
const DAY=24*60*60*1000;
let timer:NodeJS.Timeout|undefined;
let running:Promise<{submissions:number;consents:number;audit:number}>|undefined;

function parseJson(value:unknown):unknown{if(typeof value!=='string')return value;try{return JSON.parse(value);}catch{return null;}}
function validDays(value:unknown,fallback:number){return Number.isInteger(value)&&Number(value)>=30&&Number(value)<=3650?Number(value):fallback;}
async function setting(key:string){const [rows]=await pool.query<RowDataPacket[]>('SELECT value FROM site_settings WHERE `key`=?',[key]);return rows[0]?parseJson(rows[0].value) as Record<string,unknown>|null:null;}
async function deleteBatches(sql:string,days:number){let deleted=0;for(;;){const [result]=await pool.query<ResultSetHeader>(sql,[days,BATCH_SIZE]);deleted+=result.affectedRows;if(result.affectedRows<BATCH_SIZE)break;}return deleted;}

export async function purgeExpiredPersonalData(){
  if(running)return running;
  running=(async()=>{
    const [technical,privacy]=await Promise.all([setting('technical'),setting('privacy')]);
    const submissionDays=validDays(technical?.submissionRetentionDays,365);const consentDays=validDays(privacy?.consentLogRetentionDays,365);const auditDays=validDays(privacy?.auditLogRetentionDays,365);
    const [submissions,consents,audit]=await Promise.all([
      deleteBatches('DELETE FROM form_submissions WHERE created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY) ORDER BY created_at LIMIT ?',submissionDays),
      deleteBatches('DELETE FROM cookie_consent_logs WHERE created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY) ORDER BY created_at LIMIT ?',consentDays),
      deleteBatches('DELETE FROM audit_logs WHERE created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY) ORDER BY created_at LIMIT ?',auditDays),
    ]);
    logger.info({submissionDays,consentDays,auditDays,submissions,consents,audit},'Expurgo de dados vencidos concluído');
    return {submissions,consents,audit};
  })().finally(()=>{running=undefined;});
  return running;
}

export function startPrivacyRetentionJob(){
  if(timer)return;
  void purgeExpiredPersonalData().catch((error)=>logger.error({err:error},'Falha na limpeza automática de dados vencidos'));
  timer=setInterval(()=>void purgeExpiredPersonalData().catch((error)=>logger.error({err:error},'Falha na limpeza automática de dados vencidos')),DAY);
  timer.unref();
}
