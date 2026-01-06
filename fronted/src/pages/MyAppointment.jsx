import React, { useContext, useEffect, useState } from 'react'
import {AppContext} from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'

const MyAppointment = () => {

  const {backendUrl , token , getDoctorsData} = useContext(AppContext)

  const [ appointments , setAppoinments ] = useState([])
  const months = [" " , "Jan" , "Feb" , "Mar" , "Apr" ,"May" , "Jun" , "Jul" , "Aug" , "Sep" , "Oct" , "Nov" , "Dec"]

  const slotDateFromate = (slotDate) => {
    const dateArray = slotDate.split('_')
    return dateArray[0] + " " + months[Number(dateArray[1])] + " " + dateArray[2]
  }

  const getUserAppoinments = async () => {

    try {
      
      const {data} = await axios.get(backendUrl + '/api/user/appoinments', {headers:{token}})

      if (data.success && data.appointments) {
        setAppoinments([...data.appointments].reverse())
        console.log(data.appointments);
      }

    } catch (error) {
        console.log(error)
       toast.error(error.message)
    }
  }

  const cancelAppoinment = async (appointmentId) => {

    console.log('Attempting to cancel appointment with ID:', appointmentId);
    if (!appointmentId) {
      toast.error('Error: Appointment ID is missing.');
      return;
    }
    
    try {
      
      const {data} = await axios.post(backendUrl + '/api/user/cancel-appoinment', {appointmentId} , {headers:{token}})
      if (data.success) {
        toast.success(data.message)
        getUserAppoinments()
        getDoctorsData()
      }
      else{
        toast.error(data.message)
      }

    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  useEffect(() => {
    if (token) {
      getUserAppoinments()
    }
  },[token])

  return (
    <div>
      <p className='pb-3 mt-12 font-medium text-zinc-700 border-b'>My appointments</p>
      <div>
        {appointments.map((item,index) => (
          <div className='grid grid-cols-[1fr_2fr] gap-4 sm:flex sm:gap-6 py-2 border-b' key={index}>
            <div>
              <img className='w-32 bg-indigo-50' src={item.docData.image} alt=''/>
            </div>
            <div className='flex-1 text-sm text-zinc-600'>
              <p className='text-neutral-800 font-semibold'>{item.docData.name}</p>
              <p>{item.docData.speciality}</p>
              <p className='text-zinc-700 font-medium mt-1'>Address: </p>
              <p className='text-xs'>{item.docData.address.line1}</p>
              <p className='text-xs'>{item.docData.address.line2}</p>
              <p className='text-xs mt-1'><span className='text-sm text-neutral-700 font-medium'>Date & Time: </span> {slotDateFromate(item.slotDate)} |  {item.slotTime} </p>
            </div>
            <div>
            </div>

            <div className='flex flex-col gap-2 justify-end'>
              {!item.cancelled && !item.isCompleted && <button className='text-sm text-stone-500 text-center sm:min-w-48 py-2 border rounded hover:bg-blue-500 hover:text-white transition-all duration-300'>Pay Online</button>}
              {!item.cancelled && !item.isCompleted && <button onClick={() => cancelAppoinment(item._id)} className='text-sm text-stone-500 text-center sm:min-w-48 py-2 border rounded hover:bg-red-600  hover:text-white transition-all duration-300'>Cancle Appointment</button>}
              {item.cancelled && !item.isCompleted && <button className='sm:min-w-48 py-2 border border-red-500 roundede text-red-500'>Appointment cancelled</button>}
              {item.isCompleted && <button className='sm:min-w-48 py-2 border border-r-green-500 rounded text-green-500'>Completed</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MyAppointment

