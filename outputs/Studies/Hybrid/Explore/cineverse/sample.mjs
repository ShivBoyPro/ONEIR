// Batch equivalent of galaxy-field.worker.js, used only at build time.
import {generateField,hashString} from './galaxy-field.mjs'
import {readFileSync} from 'node:fs'
const {groups,config}=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(groups.map(({name,ids,clusters,semantic})=>{
const descriptors={count:ids.length,categories:ids.map(()=>0),clusters,semantic,hashes:ids.map(hashString)}
const {positions,appearance}=generateField(descriptors,{...config,seed:hashString(name)^71327})
return [[...positions],[...appearance]]
})))
