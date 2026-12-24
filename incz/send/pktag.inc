<?php
            $cinput=strstr($cinput," ");
            $cinput=trim($cinput);
            if (cleanName(str_replace(":","",$cinput))) {
              if($lvl>=100 && strlen($cinput)>=3 && strlen($cinput)<=150){
                if($cinput=="null") {
              	  $chatresult="PK tag removed";
              	  $query="delete from PKTag where Id = $Id";
              	  mysql_query($query);
                } else {
                	if(is_substr(":pk:", $cinput)) 
                	{
                		$query="select * from PKTag where Id = $Id";
                		if(($result=mysql_query($query))==TRUE &&(mysql_num_rows($result)==1)){
	                		// exists already!
  	              		$query="update PKTag set pktag = '$cinput' where Id = $Id";
    	            		mysql_query($query);
      	          		$chatresult="PK tag updated to $cinput";
        	        	} else {
          	      		// new tag!
            	    		$query="insert into PKTag(Id,pktag) values($Id,'$cinput')";
              	  		mysql_query($query);
                			$chatresult="PK tag set to $cinput";
                		}
                	} else {
                		$chatresult="PK Tag must contain :pk:, please read the manual";
                	}
                }
              }else if($lvl<50){
                $chatresult="Must be level 100 or more to set a PK tag";
              }else if(strlen($cinput)<3){
                $chatresult="PK tag must be longer then 3 chars.";
              }else if(strlen($cinput)>150){
                $chatresult="PK tag can't be longer then 150 chars";
              }
            } else {
            	$chatresult="PK tag not approved!";
            }
            
function is_substr($needle, $haystack){ 
        $pos = strpos($haystack, $needle); 
 
        if ($pos === false) { 
                return false; 
        } else { 
                return true; 
        } 
} 
            
?>
