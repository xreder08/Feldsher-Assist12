import apiClient from './client'

export async function askConsultation({ patientId, encounterId, question, photoBase64 }) {
  const { data } = await apiClient.post('/consultations', {
    patient_id: patientId,
    encounter_id: encounterId ?? null,
    question,
    photo_base64: photoBase64 ?? null,
  })
  return data
}

export async function getMyConsultations() {
  const { data } = await apiClient.get('/consultations/mine')
  return data
}

export async function getDoctorConsultations() {
  const { data } = await apiClient.get('/consultations/doctor')
  return data
}

export async function answerConsultation(id, { answer, doctorName }) {
  const { data } = await apiClient.patch(`/consultations/${id}/answer`, {
    answer,
    doctor_name: doctorName ?? null,
  })
  return data
}
