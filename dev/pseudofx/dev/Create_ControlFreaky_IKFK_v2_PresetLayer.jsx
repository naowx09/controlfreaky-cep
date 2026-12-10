#target aftereffects
(function(){
    var MATCH_NAME="Pseudo/ControlFreaky/IKFK/v2";
    var EXPECTED=["IK / FK Blend","IK","Bend Direction","Stretch","","LENGTH","Upper Length","Lower Length","","FK","Upper FK Angle","Lower FK Angle","End FK Angle","","Flip Art"];
    var comp=app.project.activeItem;
    if(!(comp&&comp instanceof CompItem)){alert("Open a composition first.","CONTROL FREAKY");return;}
    app.beginUndoGroup("Create CONTROL FREAKY IK/FK v2 FFX Source");
    try{
        var layer=comp.layers.addNull();layer.name="CF IKFK v2 FFX SOURCE";
        var fx=layer.property("ADBE Effect Parade").addProperty(MATCH_NAME);fx.name="CONTROL FREAKY IK/FK";
        var problems=[];
        for(var i=0;i<EXPECTED.length;i++){
            var p=fx.property(i+1);
            if(!p)problems.push("Missing #"+(i+1));
            else if(p.name!==EXPECTED[i])problems.push("#"+(i+1)+" expected '"+EXPECTED[i]+"' but found '"+p.name+"'.");
        }
        if(problems.length)throw new Error(problems.join("\n"));
        layer.selected=true;try{fx.selected=true;}catch(_){}
        alert("IK/FK v2 validation PASSED. Inspect all controls before saving an FFX.","CONTROL FREAKY");
    }catch(err){alert("IK/FK v2 validation FAILED.\n\n"+err.toString()+"\n\nDO NOT SAVE AN FFX.","CONTROL FREAKY");}
    finally{app.endUndoGroup();}
})();
