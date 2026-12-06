import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {verify} from 'node:crypto';
const key="-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAzGyLL4lX24ojp+gCmgzr+c2Z/B2ebjV2Ojmi/eNJDnU=\n-----END PUBLIC KEY-----\n";
const token='eyJuYW1lIjoiUmFpZGVuLU1EIiwiaWQiOiJyYWlkZW4tbWQifQ==', signature='OIw0B+Gc2hdlIAw/OiiTbcsT96ryUuIu4msNzz0t4V6nyGCUq0yMtD0L1y9xlW1oouzl/T3oxZh8PRb0KBTbCA==';
export function loadConfig(root){
 const bytes=Buffer.from(token,'base64');
 if(!verify(null,bytes,key,Buffer.from(signature,'base64')))throw Error('Identidade do bot inválida.');
 const brand=JSON.parse(bytes.toString('utf8'));
 const config=JSON.parse(readFileSync(resolve(root,'config.json'),'utf8'));
 return {...config,...brand,version:'19.0.0'};
}
