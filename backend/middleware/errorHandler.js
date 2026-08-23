

// handling routes that dont exist
export const notFound = (req, res, next) => {
    res.status(404).json({
        message:`Routes not found : ${req.originalUrl}`
    })
}

// handling errors
export const errorHandler = (err, req, res, next)=>{
    console.error(err);
    const status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
    res.status(status).json({
        message:err.message||"Server error"
    })   
}
