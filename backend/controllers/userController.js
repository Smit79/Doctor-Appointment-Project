import validator from 'validator'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import userModel from '../models/userModel.js'
import {v2 as cloudinary} from 'cloudinary'
import doctorModel from '../models/doctorModel.js'
import appoinmentModel from '../models/appoinmentModel.js'

// API to register user
const registerUser = async (req,res) => {

    try {
        
        const { name , email , password } = req.body

        // checking for all data 
        if( !name || !email || !password ){
            return res.json({success:false , message:"Missing Details"})
        }

        // validating e-mail format
        if(!validator.isEmail(email)){
            return res.json({success:false , message:"Please enter a valid e-mail"})
        }

        // validating the password
        if(password.length < 8){
            return res.json({success:false , message:"Please enter a strong password"})
        }

        // hashing doctor password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const userData = {
            name,
            email,
            password:hashedPassword
        }

        const newUser = new userModel(userData)
        const user = await newUser.save()

        const token = jwt.sign({id:user.id} , process.env.JWT_SECRET)

        res.json({success:true , token})

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
} 

//API for user login
const loginUser = async (req,res) => {

    try {
        
        const {email,password} = req.body
        const user = await userModel.findOne({email})
        
        if (!user) {
            return res.json({success:false , message:'User does not exist'})
        }

        const isMatch = await bcrypt.compare(password , user.password)

        if(isMatch){
            const token = jwt.sign({id:user.id} , process.env.JWT_SECRET )
            res.json({success:true,token})
        }
        else{
            res.json({success:false , message:'Invaild credentials'})
        }

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
}

// API to get user profile data
const getProfile = async (req,res) => {

    try {

        const userId  = req.userId
        const userData = await userModel.findById(userId).select('-password')

        res.json({success:true , userData})

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
}

// API to update usre profile
const updateProfile = async (req,res) => {

    try {
        
        const userId = req.userId;
        const { name , phone , address , dob , gender} = req.body
        const imageFile = req.file

        if ( !name || !phone || !dob || !gender) {
            return res.json({success:false , message:'Data Missing'})
        }
        await userModel.findByIdAndUpdate(userId , {name,phone,address:JSON.parse(address),dob,gender})

        if (imageFile) {
            
            // upload image to cloudinary
            const imageUpload = await cloudinary.uploader.upload(imageFile.path , {resource_type:'image'})
            const imageURL = imageUpload.secure_url

            await userModel.findByIdAndUpdate(userId , {image:imageURL})
        }

        res.json({success:true , message:'Profile Updated'})

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
}

// API to book appoinment
const bookAppoinment = async (req,res) => {

    try {
        
        const userId = req.userId 
        const { docId , slotDate , slotTime} = req.body
        const docData = await doctorModel.findById(docId).select('-password')

        if (!docData.available) {
            return res.json({success:false , message:'Doctor not Available'})
        }

        let slots_booked = docData.slots_booked

        // checking for slots availability
        if (slots_booked[slotDate]) {
            if (slots_booked[slotDate].includes(slotTime)) {
                return res.json({success:false , message:'slot not Available'})
            }
            else{
                slots_booked[slotDate].push(slotTime)
            }
        }
        else{
            slots_booked[slotDate] = []
            slots_booked[slotDate].push(slotTime)
        }

        const userData = await userModel.findById(userId).select('-password')
        delete docData.slots_booked

        const appoinmentData = {
            userId,
            docId,
            userData,
            docData,
            amount:docData.fees,
            slotTime,
            slotDate,
            Date: Date.now()
        }

        const newAppoinment = new appoinmentModel(appoinmentData)
        await newAppoinment.save()

        // save new slots data in doctors data
        await doctorModel.findByIdAndUpdate(docId , {slots_booked})

        res.json({success:true , message:'Appoinment Booked'})

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
}

// API to get user appoinments for fronted my-appointment page
const listAppoinment = async (req,res) => {

    try {
        const userId = req.userId
        const appoinments = await appoinmentModel.find({userId})

       res.json({success: true,appointments: appoinments})

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
}

// API to cancel appointment
const cancleAppoinment = async (req,res) => {

    try {

        const userId = req.userId
        const { appointmentId } = req.body
        const appoinmentData = await appoinmentModel.findById(appointmentId)

        if (!appoinmentData) {
            return res.json({success:false , message:'Appointment not found'})
        }
        
        // verify appoinment user
        if (appoinmentData.userId !== userId) {
            return res.json({success:false , message:'Unauthorized action'})
        }

        await appoinmentModel.findByIdAndUpdate(appointmentId , {cancelled:true})

        // releasing doctor slot
        const { docId , slotDate , slotTime } = appoinmentData

        const doctorData = await doctorModel.findById(docId)

        let slots_booked = doctorData.slots_booked

        slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)

        await doctorModel.findByIdAndUpdate(docId , {slots_booked})
        res.json({success:true , message:'Appointment Cancelled'})

    } catch (error) {
        console.log(error)
        res.json({success:false , message:error.message})
    }
}


export { registerUser , loginUser , getProfile , updateProfile , bookAppoinment , listAppoinment , cancleAppoinment}