import React from 'react';
import {nutritionText} from './us-nutrition-label-content.mjs';
// Translate interface text only; customer names, sources and serving bases are marked translate=no.
export function nutritionTree(node,code){
 if(typeof node==='string')return nutritionText(node,code);
 if(Array.isArray(node))return node.map(n=>nutritionTree(n,code));
 if(!React.isValidElement(node)||node.props.translate==='no')return node;
 const props={};for(const key of ['aria-label','placeholder','title'])if(typeof node.props[key]==='string')props[key]=nutritionText(node.props[key],code);
 if(node.props.children!==undefined)props.children=React.Children.map(node.props.children,n=>nutritionTree(n,code));
 return React.cloneElement(node,props);
}
