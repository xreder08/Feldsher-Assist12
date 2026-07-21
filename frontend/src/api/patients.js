import apiClient from './client'

export async function createPatient({ fullName, age, gender, village, note }) {
  const { data } = await apiClient.post('/patients', {
    full_name: fullName,
    age: age ?? null,
    gender: gender ?? null,
    village: village ?? null,
    note: note ?? null,
  })
  return data
}

export async function listPatients() {
  const { data } = await apiClient.get('/patients')
  return data
}

export async function getPatientDetail(id) {
  const { data } = await apiClient.get(`/patients/${id}`)
  return data
}
