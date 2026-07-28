import { rm, writeFile } from 'fs/promises';
import { createWriteStream } from 'fs';
import { ObjectId } from 'mongodb';
import path from 'path';
import File from '../models/fileModel.js';
import Directory from '../models/directoryModels.js';

export const getFile = async (req,res)=>{
    const {id} = req.params
    // const db = req.db;
    // const fileCollection = db.collection("files");
    // const dirCollection = db.collection("directories");
    // const fileData = filesData.find((file)=> file.id === id)
    const fileData = await File.findOne({_id: id, userId: req.user._id});
    console.log(fileData);
    
    if(!fileData){
        return res.status(404).json({
            message: "File Not Found"
        })
    }
    // const parentDir = directoriesData.find((dir) => dir.id === fileData.parentDirId )
    // const parentDir = await dirCollection.findOne({_id: fileData.parentDirId});
    // if (!parentDir) {
    //     return res.status(404).json({ error: "Parent directory not found!" });
    //   }
    // if(parentDir.userId !== req.user.id){
    //     return res.status(401).json({error : "Access Denied"})
    // }
    const extension = fileData.extension;
    const filePath = `${process.cwd()}/storage/${id}${extension}`;
    //res.setHeader('Access-Control-Expose-Headers', 'Content-Range');
    // console.log(req.query.action);
    if(req.query.action === 'download'){
        //res.setHeader('Content-Disposition', `attachment; filename="${fileData.name}"`);
        res.download(filePath, fileData.name)
       //console.log("hi");
    }
    return res.sendFile(`${process.cwd()}/storage/${id}${extension}`,(err)=>{
        if(!res.headersSent && err){
            return res.status(404).json({
                message: "File Not Found"
            })
        }
    })

}

export const uploadFile = async (req, res) => {  
   const parentDirId = req.params.parentDirId || req.user.rootDirId;
   const filename = decodeURIComponent(req.headers.filename || 'untitled');
//    const db = req.db;

  //  const parentDirData = directoriesData.find(dir => dir.id === parentDirId);
    // const dirCollection = db.collection("directories");
    // const fileCollection = db.collection("files");
    try{
        const parentDirData = await Directory.findOne({_id: parentDirId, userId: req.user._id});

   if (!parentDirData) {
     return res.status(404).json({ error: "Parent directory not found" });
   }
    const extension = path.extname(filename);
   const insertedFile = await File.insertOne({
       extension,
       name: filename,
       parentDirId: parentDirData._id,
       userId: req.user._id,
   });
//    console.log(insertedFile.id);
   const id = insertedFile.id;
   const fullFileName = `${id}${extension}`;
   const writeStream = createWriteStream(`./storage/${fullFileName}`);
   
   req.pipe(writeStream);
   
   req.on('end', async () => {
      return res.json({
             message: "File Uploaded"
     });
   });

   writeStream.on('error', async (err) => {
       await File.deleteOne({_id: insertedFile.id});
       await rm(`./storage/${fullFileName}`, { force: true });
       return res.status(500).json({
           message: "File upload failed",
           error: err.message,
       });
   });
    }
    catch(err){
        console.dir(err.errInfo.details, { depth: null });
        return res.status(500).json({
            message: "File upload failed",
            error: err.message,
        });
    }
}

export const deleteFile = async (req, res, next) => {
    const { id } = req.params;
    // const db = req.db;
    // const fileCollection = db.collection("files");
    // const dirCollection = db.collection("directories");
    // const fileIndex = filesData.findIndex((file) => file.id === id);
    const fileData = await File.findOne({_id: id, userId: req.user._id});
    
  
    // Check if file exists
    if (!fileData) {
      return res.status(404).json({ error: "File not found!" });
    }
  
    // const fileData = filesData[fileIndex];
  
    // Check parent directory ownership
    // const parentDir = directoriesData.find((dir) => dir.id === fileData.parentDirId);
    // if (!parentDir) {
    //   return res.status(404).json({ error: "Parent directory not found!" });
    // }
    // if (parentDir.userId !== req.user.id) {
    //   return res.status(403).json({ error: "You don't have access to this file." });
    // }
  
    try {
      // Remove file from filesystem
      await rm(`./storage/${id}${fileData.extension}`);
  
      // Remove file from DB
      // filesData.splice(fileIndex, 1);
      // parentDir.files = parentDir.files.filter((fileId) => fileId !== id);
      await File.deleteOne({_id: id});
  
      // Persist changes
      // await writeFile("./filesDB.json", JSON.stringify(filesData));
      // await writeFile("./directoriesDB.json", JSON.stringify(directoriesData));
  
      return res.status(200).json({ message: "File Deleted Successfully" });
    } catch (err) {
      next(err);
    }
  }

export const renameFile = async(req,res)=>{
        
        // const filename = path.join("/" ,req.params[0])
        const {id} = req.params
        // const db = req.db;
        // const fileCollection = db.collection("files");
        // const dirCollection = db.collection("directories");

        const fileData = await File.findOne({_id: id, userId: req.user._id});


        if (!fileData) {
            return res.status(404).json({ error: "File not found!" });
          }

          // const parentDir = directoriesData.find((dir) => dir.id === fileData.parentDirId);
          // if (!parentDir) {
          //   return res.status(404).json({ error: "Parent directory not found!" });
          // }

          // if (parentDir.userId !== req.user.id) {
          //   return res.status(403).json({ error: "You don't have access to this file." });
          // }
        // fileData.name = req.body.newFileName




        try{
            // await writeFile("./filesDB.json",JSON.stringify(filesData))
            await File.updateOne(
                {_id: id},
                {$set: {name: req.body.newFileName}}
            )
            return res.json({
            message: "File Renamed"
        })
        }
        catch(err){
            err.status = 510
            next(err)
        }
    // try{
    //     await rename(`./Storage/${filename}`,
    //         `./Storage/${req.body.newFileName}`);
    //         res.json({
    //             message: "File Renamed"
    //         })
    // }
    // catch{
    //     res.status(500).json({
    //         message: "File Not Found"
    //     })
    // }
    }