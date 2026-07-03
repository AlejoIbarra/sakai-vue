<script setup>
import { ref, onMounted, watch } from 'vue';
import { useToast } from 'primevue/usetoast';
import { apiClinical, isDemoMode, getActiveTenant } from '@/service/api';

const toast = useToast();
const patients = ref([]);
const selectedPatient = ref(null);
const loadingPatients = ref(false);
const savingRecord = ref(false);

const recordsTimeline = ref([]);

const historyTypes = [
    {
        id: 'consulta_general',
        name: 'Consulta Médica General',
        loinc: '11488-4',
        cups: '890201',
        fields: []
    },
    {
        id: 'lactante_menor_2m',
        name: 'Atención integral al lactante menor de 2 meses',
        loinc: '11540-2',
        cups: '890201',
        fields: [
            { id: 'perimetroCefalico', label: 'Perímetro Cefálico (cm)', type: 'text', placeholder: 'Ej: 35' },
            { id: 'pesoEdad', label: 'Valoración Peso/Edad (Percentil)', type: 'select', options: ['Bajo peso', 'Adecuado', 'Riesgo de sobrepeso'] },
            { id: 'reflejosNeonatales', label: 'Reflejos Neonatales', type: 'select', options: ['Normales', 'Asimétricos', 'Ausentes'] }
        ]
    },
    {
        id: 'nino_2m_5a',
        name: 'Atención integral al niño de 2 meses a 5 años',
        loinc: '11540-2',
        cups: '890301',
        fields: [
            { id: 'hitosDesarrollo', label: 'Hitos del Desarrollo Evaluados', type: 'text', placeholder: 'Ej: Balbucea, sigue objetos, sostiene cabeza...' },
            { id: 'percentilPeso', label: 'Percentil Peso/Talla', type: 'select', options: ['Desnutrición', 'Riesgo de desnutrición', 'Eutrófico', 'Sobrepeso', 'Obesidad'] },
            { id: 'vacunasAlDia', label: 'Esquema de Vacunación Completo', type: 'select', options: ['Sí', 'No', 'Incompleto para la edad'] }
        ]
    },
    {
        id: 'embarazada',
        name: 'Atención integral embarazada Recién nacido',
        loinc: '34127-1',
        cups: '890201',
        fields: [
            { id: 'semanasGestacion', label: 'Semanas de Gestación', type: 'text', placeholder: 'Ej: 24.3' },
            { id: 'alturaUterina', label: 'Altura Uterina (cm)', type: 'text', placeholder: 'Ej: 22' },
            { id: 'frecuenciaCardiacaFetal', label: 'Frecuencia Cardíaca Fetal (lpm)', type: 'text', placeholder: 'Ej: 140' }
        ]
    },
    {
        id: 'trabajo_social',
        name: 'Consulta trabajo social',
        loinc: '11506-3',
        cups: '890206',
        fields: [
            { id: 'diagnosticoSocial', label: 'Diagnóstico Social / Familiar', type: 'textarea', placeholder: 'Escriba la valoración social...' },
            { id: 'redesApoyo', label: 'Redes de Apoyo Identificadas', type: 'text', placeholder: 'Ej: Familiar directo, comunidad, instituciones...' },
            { id: 'riesgoSocial', label: 'Nivel de Riesgo Social', type: 'select', options: ['Bajo', 'Medio', 'Alto'] }
        ]
    },
    {
        id: 'epicrisis',
        name: 'Epicrisis',
        loinc: '11490-0',
        cups: 'N/A',
        fields: [
            { id: 'resumenEgreso', label: 'Resumen de Egreso Clínico', type: 'textarea', placeholder: 'Resuma la evolución del paciente durante el servicio...' },
            { id: 'condicionEgreso', label: 'Condición de Egreso', type: 'select', options: ['Mejoría', 'Fallecido', 'Remisión a otra institución', 'Alta voluntaria'] }
        ]
    },
    {
        id: 'epicrisis_hosp',
        name: 'Epicrisis Hospitalización',
        loinc: '11490-0',
        cups: 'N/A',
        fields: [
            { id: 'resumenHosp', label: 'Resumen de Hospitalización', type: 'textarea', placeholder: 'Escriba el resumen del período hospitalario...' },
            { id: 'procedimientosRealizados', label: 'Procedimientos Clínicos Realizados', type: 'textarea', placeholder: 'Procedimientos y exámenes diagnósticos...' },
            { id: 'indicacionesPostHosp', label: 'Indicaciones y Medicamentos Post-Hospitalización', type: 'textarea', placeholder: 'Medicamentos ambulatorios, alarmas...' }
        ]
    },
    {
        id: 'fisioterapia_urg',
        name: 'Fisioterapia Urgencias',
        loinc: '11506-3',
        cups: '890209',
        fields: [
            { id: 'evaluacionMotora', label: 'Evaluación de Función Motora y Articular', type: 'textarea', placeholder: 'Describa arcos de movimiento, fuerza...' },
            { id: 'escalaDolor', label: 'Escala Visual Análoga del Dolor (1-10)', type: 'select', options: ['1 (Mínimo)', '2', '3', '4', '5 (Moderado)', '6', '7', '8', '9', '10 (Máximo)'] },
            { id: 'planFisioterapeutico', label: 'Plan de Intervención Fisioterapéutico', type: 'textarea', placeholder: 'Ejercicios, termoterapia, etc...' }
        ]
    },
    {
        id: 'hosp_general',
        name: 'Historia clínica Hospitalización',
        loinc: '34117-2',
        cups: 'N/A',
        fields: [
            { id: 'camaAsignada', label: 'Servicio / Cama Asignada', type: 'text', placeholder: 'Ej: Piso 3 - Cama 302-A' },
            { id: 'antecedentesHosp', label: 'Antecedentes Patológicos Relevantes', type: 'textarea', placeholder: 'Antecedentes quirúrgicos, alérgicos...' },
            { id: 'planTratamientoHosp', label: 'Plan de Tratamiento Hospitalario', type: 'textarea', placeholder: 'Fluidos, medicamentos endovenosos...' }
        ]
    },
    {
        id: 'hosp_evolucion',
        name: 'Historia clínica Hospitalización evolución',
        loinc: '11506-3',
        cups: 'N/A',
        fields: [
            { id: 'evolucionSubjetiva', label: 'Evolución Subjetiva (Reporte del Paciente)', type: 'textarea', placeholder: 'Cómo refiere sentirse el paciente hoy...' },
            { id: 'cambiosTratamiento', label: 'Modificaciones al Plan de Manejo', type: 'textarea', placeholder: 'Ajustes en dosis, suspensión de fármacos...' },
            { id: 'criterioAlta', label: 'Pendientes Clínicos para el Alta', type: 'textarea', placeholder: 'Laboratorios, interconsultas para egreso...' }
        ]
    },
    {
        id: 'recien_nacido',
        name: 'Historia clínica recién nacido',
        loinc: '34127-1',
        cups: 'N/A',
        fields: [
            { id: 'apgar1min', label: 'APGAR al 1er Minuto (0-10)', type: 'text', placeholder: 'Ej: 8' },
            { id: 'apgar5min', label: 'APGAR a los 5 Minutos (0-10)', type: 'text', placeholder: 'Ej: 9' },
            { id: 'somatometriaNB', label: 'Somatometría (Peso g / Talla cm / PC cm)', type: 'text', placeholder: 'Ej: 3200g - 50cm - 34cm' },
            { id: 'grupoSanguineoCordocentesis', label: 'Grupo Sanguíneo Cordón', type: 'select', options: ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] }
        ]
    },
    {
        id: 'nutricion_urg',
        name: 'Nutricion urgencias',
        loinc: '11506-3',
        cups: '890205',
        fields: [
            { id: 'evaluacionNutricional', label: 'Evaluación Nutricional / Pliegues Cutáneos', type: 'textarea', placeholder: 'Describa el estado nutricional...' },
            { id: 'diagnosticoNutricional', label: 'Diagnóstico Nutricional Principal', type: 'select', options: ['Eutrófico', 'Desnutrición Aguda', 'Desnutrición Crónica', 'Sobrepeso', 'Obesidad I', 'Obesidad II/III'] },
            { id: 'planNutricional', label: 'Indicaciones Nutricionales', type: 'textarea', placeholder: 'Dieta hiperproteica, fraccionada, etc...' }
        ]
    },
    {
        id: 'psicologia_urg',
        name: 'Psicologia urgencias',
        loinc: '11506-3',
        cups: '890207',
        fields: [
            { id: 'examenMental', label: 'Examen Mental (Aspecto, Afecto, Sensorio, Juicio)', type: 'textarea', placeholder: 'Describa el examen mental actual...' },
            { id: 'riesgoAutolisis', label: 'Ideación o Riesgo Suicida / Autoagresión', type: 'select', options: ['Ausente', 'Ideación pasiva', 'Plan estructurado', 'Riesgo inminente'] },
            { id: 'recomendacionesPsico', label: 'Recomendaciones y Plan de Psicoorientación', type: 'textarea', placeholder: 'Canalización, pautas de manejo...' }
        ]
    },
    {
        id: 'urgencias',
        name: 'Urgencias',
        loinc: '34111-5',
        cups: '890701',
        fields: [
            { id: 'triage', label: 'Clasificación de Triage', type: 'select', options: ['Triage I (Rojo)', 'Triage II (Naranja)', 'Triage III (Amarillo)', 'Triage IV (Verde)', 'Triage V (Azul)'] },
            { id: 'motivoUrgencia', label: 'Detalle del Motivo de Ingreso a Urgencias', type: 'textarea', placeholder: 'Breve descripción del incidente...' },
            { id: 'destinoPaciente', label: 'Destino Probable del Paciente', type: 'select', options: ['Observación Urgencias', 'Paso a Piso / Hospitalización', 'Alta médica con signos de alarma', 'Remisión'] }
        ]
    },
    {
        id: 'urgencias_evolucion',
        name: 'Urgencias evolución',
        loinc: '11506-3',
        cups: 'N/A',
        fields: [
            { id: 'estadoGeneralUrg', label: 'Estado General y Revaloración Triage', type: 'textarea', placeholder: 'Cómo evoluciona el cuadro de ingreso...' },
            { id: 'pendientesExamenes', label: 'Exámenes de Laboratorio o Imágenes Pendientes', type: 'textarea', placeholder: 'Hemograma, RX de Tórax en espera...' }
        ]
    },
    {
        id: 'violencia_sexual',
        name: 'Víctima violencia sexual',
        loinc: '47045-0',
        cups: '890201',
        fields: [
            { id: 'protocoloCustodia', label: 'Protocolo de Custodia de Evidencias Iniciado', type: 'select', options: ['Sí', 'No', 'No Aplica'] },
            { id: 'kitUrgenciasEntregado', label: 'Kit Profiláctico Post-Exposición Entregado', type: 'select', options: ['Sí', 'No'] },
            { id: 'valoracionForense', label: 'Hallazgos Físicos de Valoración Médico-Forense', type: 'textarea', placeholder: 'Registro de lesiones, muestras tomadas...' }
        ]
    }
];

const selectedHistoryType = ref(historyTypes[0]);

const newRecord = ref({
    historyType: 'consulta_general',
    reason: '',
    anamnesis: '',
    vitals: {
        weight: '',
        height: '',
        heartRate: '',
        bloodPressure: '',
        temperature: ''
    },
    diagnosticCode: 'J00',
    procedureCode: '',
    plan: '',
    specialized: {}
});

// Watch for historyType change to initialize specialized object
watch(() => newRecord.value.historyType, (newTypeVal) => {
    const found = historyTypes.find(t => t.id === newTypeVal);
    selectedHistoryType.value = found || historyTypes[0];
    newRecord.value.specialized = {};
    if (found && found.fields) {
        found.fields.forEach(f => {
            newRecord.value.specialized[f.id] = '';
        });
    }
});

const commonDiagnostics = [
    { code: 'J00', label: 'J00 - Rinofaringitis aguda (resfriado común)' },
    { code: 'I10', label: 'I10 - Hipertensión esencial (primaria)' },
    { code: 'E11', label: 'E11 - Diabetes mellitus no insulinodependiente (Tipo 2)' },
    { code: 'K30', label: 'K30 - Dispepsia' },
    { code: 'M54.5', label: 'M54.5 - Lumbago no especificado' },
    { code: 'J20', label: 'J20 - Bronquitis aguda' },
    { code: 'Z00.0', label: 'Z00.0 - Examen médico general' }
];

const commonProcedures = [
    { code: '890201', label: '890201 - Consulta de medicina general' },
    { code: '890301', label: '890301 - Consulta de medicina especializada' },
    { code: '902204', label: '902204 - Hemograma completo (Laboratorio)' },
    { code: '895100', label: '895100 - Electrocardiograma de ritmo' },
    { code: '931000', label: '931000 - Fisioterapia / Terapia física integral' },
    { code: '939401', label: '939401 - Terapia respiratoria (nebulización)' },
    { code: '861101', label: '861101 - Sutura de herida en piel y tejido celular' },
    { code: '992501', label: '992501 - Inyección o infusión de medicamento profiláctico/terapéutico' }
];

const mockDefaultPatients = [
    { id: '1', identifier: '1020304050', firstName: 'Juan Camilo', lastName: 'Pérez Silva', gender: 'MALE', birthDate: '1985-05-12', email: 'juan.perez@email.com', phone: '3102224455', epsId: 'sura', regime: 'Contributivo' },
    { id: '2', identifier: '52304050', firstName: 'María Constanza', lastName: 'Gómez Restrepo', gender: 'FEMALE', birthDate: '1978-09-24', email: 'maria.gomez@email.com', phone: '3156667788', epsId: 'sanitas', regime: 'Contributivo' }
];

const loadPatients = async () => {
    loadingPatients.value = true;
    try {
        if (isDemoMode()) {
            const local = localStorage.getItem('salud_mock_patients');
            patients.value = local ? JSON.parse(local) : mockDefaultPatients;
            return;
        }

        const response = await apiClinical.get('/patients');
        patients.value = response.data;
    } catch (error) {
        console.error('Error loading patients:', error);
        const local = localStorage.getItem('salud_mock_patients');
        patients.value = local ? JSON.parse(local) : mockDefaultPatients;
    } finally {
        loadingPatients.value = false;
    }
};

const getPatientAge = (birthDateString) => {
    if (!birthDateString) return 'N/A';
    const birthDate = new Date(birthDateString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return `${age} años`;
};

const loadTimeline = () => {
    if (!selectedPatient.value) {
        recordsTimeline.value = [];
        return;
    }

    const key = `salud_records_${selectedPatient.value.identifier}`;
    const local = localStorage.getItem(key);

    if (local) {
        recordsTimeline.value = JSON.parse(local);
    } else {
        // Sembrar algunos registros por defecto para dar un aspecto profesional
        const defaultRecords = [
            {
                date: '2026-03-10T14:30:00Z',
                doctor: 'Dr. Fernando López (Medicina General)',
                historyType: 'consulta_general',
                reason: 'Control de hipertensión arterial',
                anamnesis: 'Paciente refiere sentirse bien, sin cefalea ni mareos. Ha tomado la medicación formulada (Losartán) de forma diaria.',
                vitals: { weight: '74', height: '172', heartRate: '72', bloodPressure: '120/80', temperature: '36.5' },
                diagnosticCode: 'I10',
                plan: 'Continuar con Losartán 50mg cada 12 horas. Próximo control en 3 meses.',
                specialized: {}
            },
            {
                date: '2025-11-15T09:15:00Z',
                doctor: 'Dra. Helena Bermúdez (Medicina General)',
                historyType: 'consulta_general',
                reason: 'Sintomas gripales',
                anamnesis: 'Paciente asiste por cuadro de 3 días de evolución consistente en rinorrea, tos seca no cianosante y picos febriles no cuantificados.',
                vitals: { weight: '75', height: '172', heartRate: '85', bloodPressure: '118/75', temperature: '38.2' },
                diagnosticCode: 'J00',
                plan: 'Acetaminofén 500mg vía oral cada 6 horas por 3 días. Abundantes líquidos. Reposo en casa.',
                specialized: {}
            }
        ];
        localStorage.setItem(key, JSON.stringify(defaultRecords));
        recordsTimeline.value = defaultRecords;
    }
};

// Escuchar cambios de paciente seleccionado para cargar su historial
watch(selectedPatient, () => {
    loadTimeline();
});

const saveEncounter = async () => {
    if (!selectedPatient.value) {
        toast.add({ severity: 'warn', summary: 'Paciente no seleccionado', detail: 'Debe seleccionar un paciente para registrar el encuentro.', life: 3000 });
        return;
    }
    if (!newRecord.value.reason.trim() || !newRecord.value.anamnesis.trim() || !newRecord.value.plan.trim()) {
        toast.add({ severity: 'warn', summary: 'Campos vacíos', detail: 'Por favor complete Motivo de Consulta, Enfermedad Actual e Indicaciones.', life: 3000 });
        return;
    }

    savingRecord.value = true;
    try {
        const username = localStorage.getItem('salud_username') || 'Dr. Médico';
        const record = {
            date: new Date().toISOString(),
            doctor: `${username} (Médico de Turno)`,
            historyType: newRecord.value.historyType,
            reason: newRecord.value.reason,
            anamnesis: newRecord.value.anamnesis,
            vitals: { ...newRecord.value.vitals },
            diagnosticCode: newRecord.value.diagnosticCode,
            procedureCode: newRecord.value.procedureCode,
            plan: newRecord.value.plan,
            specialized: { ...newRecord.value.specialized }
        };

        const key = `salud_records_${selectedPatient.value.identifier}`;
        const updatedTimeline = [record, ...recordsTimeline.value];
        localStorage.setItem(key, JSON.stringify(updatedTimeline));
        recordsTimeline.value = updatedTimeline;

        toast.add({ severity: 'success', summary: 'Nota Guardada', detail: 'La consulta médica ha sido guardada en el historial del paciente.', life: 3000 });

        // Limpiar formulario
        newRecord.value = {
            historyType: 'consulta_general',
            reason: '',
            anamnesis: '',
            vitals: { weight: '', height: '', heartRate: '', bloodPressure: '', temperature: '' },
            diagnosticCode: 'J00',
            procedureCode: '',
            plan: '',
            specialized: {}
        };
        selectedHistoryType.value = historyTypes[0];
    } catch (error) {
        console.error('Error saving record:', error);
        toast.add({ severity: 'error', summary: 'Error al Guardar', detail: 'Ocurrió un error al persistir la historia clínica.', life: 3000 });
    } finally {
        savingRecord.value = false;
    }
};

const formatDate = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const getDiagnosticLabel = (code) => {
    const found = commonDiagnostics.find((d) => d.code === code);
    return found ? found.label : code;
};

const getProcedureLabel = (code) => {
    if (!code) return 'Ninguno';
    const found = commonProcedures.find((p) => p.code === code);
    return found ? found.label : code;
};

const getHistoryTypeName = (typeId) => {
    const found = historyTypes.find(t => t.id === typeId || t.name === typeId);
    return found ? found.name : 'Consulta Médica General';
};

const getFieldLabel = (typeId, fieldId) => {
    const typeObj = historyTypes.find(t => t.id === typeId || t.name === typeId);
    if (typeObj && typeObj.fields) {
        const f = typeObj.fields.find(field => field.id === fieldId);
        if (f) return f.label;
    }
    return fieldId;
};

const exportToPDF = (record) => {
    const activeTenant = getActiveTenant();
    const clinicId = activeTenant ? activeTenant.id : 'demo';
    const clinicName = activeTenant ? activeTenant.name : 'Project Salud';
    const clinicLogo = localStorage.getItem(`salud_logo_clinic_${clinicId}`) || '';
    const epsLogo = localStorage.getItem(`salud_logo_eps_${clinicId}`) || '';

    const p = selectedPatient.value;
    if (!p) return;

    const typeMeta = historyTypes.find(t => t.id === record.historyType || t.name === record.historyType) || {
        name: record.historyType || 'Consulta Médica General',
        loinc: '11488-4',
        cups: '890201'
    };

    let specializedHtml = '';
    if (record.specialized && Object.keys(record.specialized).length > 0) {
        let rows = '';
        const fieldsMeta = (historyTypes.find(t => t.id === record.historyType || t.name === record.historyType) || {}).fields || [];
        for (const [key, value] of Object.entries(record.specialized)) {
            if (value) {
                const fieldMeta = fieldsMeta.find(f => f.id === key) || { label: key };
                const isFullWidth = fieldMeta.type === 'textarea';
                rows += `
                    <tr style="${isFullWidth ? 'grid-column: span 2;' : ''}">
                        <td style="padding: 6px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top;">
                            <strong style="color: #64748b; font-size: 10px; text-transform: uppercase; display: block;">${fieldMeta.label}</strong>
                            <span style="font-size: 12px; color: #1e293b; font-weight: 600;">${value}</span>
                        </td>
                    </tr>
                `;
            }
        }
        if (rows) {
            specializedHtml = `
                <div style="margin-top: 15px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background-color: #fafbfc;">
                    <div style="font-size: 11px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.5px;">Valoración de Formato Especializado</div>
                    <table style="width: 100%; border-collapse: collapse;">
                        ${rows}
                    </table>
                </div>
            `;
        }
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        toast.add({ severity: 'error', summary: 'Pop-up Bloqueado', detail: 'Habilite ventanas emergentes para ver y descargar el PDF.', life: 4000 });
        return;
    }

    const htmlContent = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Historia Clínica - ${p.firstName} ${p.lastName}</title>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
                body {
                    font-family: 'Inter', sans-serif;
                    color: #334155;
                    margin: 0;
                    padding: 40px;
                    line-height: 1.5;
                    font-size: 12px;
                }
                .header-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 25px;
                }
                .header-logo-cell {
                    width: 150px;
                    vertical-align: middle;
                }
                .header-title-cell {
                    text-align: center;
                    vertical-align: middle;
                }
                .logo-img {
                    max-height: 70px;
                    max-width: 140px;
                    object-fit: contain;
                }
                .clinic-title {
                    font-size: 18px;
                    font-weight: 800;
                    color: #1e3a8a;
                    margin: 0;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .doc-subtitle {
                    font-size: 12px;
                    color: #475569;
                    margin: 4px 0 0 0;
                    font-weight: 700;
                    letter-spacing: 1px;
                }
                .patient-card {
                    background-color: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 15px;
                    margin-bottom: 25px;
                }
                .patient-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 12px;
                }
                .patient-field {
                    display: flex;
                    flex-direction: column;
                }
                .field-label {
                    font-size: 9px;
                    color: #64748b;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .field-value {
                    font-size: 12px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-top: 2px;
                }
                .record-card {
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 20px;
                    margin-bottom: 25px;
                }
                .record-section-title {
                    font-size: 10px;
                    font-weight: 850;
                    color: #1e3a8a;
                    text-transform: uppercase;
                    margin-top: 15px;
                    margin-bottom: 5px;
                    letter-spacing: 0.5px;
                }
                .record-section-content {
                    font-size: 12px;
                    color: #334155;
                    margin: 0 0 10px 0;
                    white-space: pre-wrap;
                }
                .meta-badge {
                    display: inline-block;
                    font-size: 10px;
                    font-weight: 750;
                    background-color: #eff6ff;
                    color: #1d4ed8;
                    padding: 3px 8px;
                    border-radius: 6px;
                    border: 1px solid #bfdbfe;
                    margin-right: 8px;
                }
                .vitals-bar {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 15px;
                    background-color: #f1f5f9;
                    padding: 10px 15px;
                    border-radius: 8px;
                    margin: 10px 0;
                }
                .vitals-item {
                    font-size: 11px;
                    color: #475569;
                }
                .vitals-item strong {
                    color: #0f172a;
                }
                .signature-section {
                    margin-top: 60px;
                    width: 100%;
                    display: flex;
                    justify-content: space-between;
                }
                .signature-box {
                    width: 250px;
                    border-top: 1px solid #cbd5e1;
                    padding-top: 8px;
                    text-align: center;
                    font-size: 11px;
                    color: #475569;
                }
                .signature-title {
                    font-weight: 700;
                    color: #1e293b;
                }
                @media print {
                    body {
                        padding: 0;
                    }
                    .no-print {
                        display: none;
                    }
                }
            </style>
        </head>
        <body>
            <div style="text-align: right; margin-bottom: 15px;" class="no-print">
                <button onclick="window.print();" style="background-color: #2563eb; color: white; border: none; padding: 8px 16px; font-size: 12px; font-weight: 600; border-radius: 6px; cursor: pointer;">Imprimir / Guardar PDF</button>
            </div>

            <table class="header-table">
                <tr>
                    <td class="header-logo-cell">
                        ${clinicLogo ? `<img src="${clinicLogo}" class="logo-img" alt="Logo Clínica" />` : `<div style="width: 50px; height: 50px; background-color: #2563eb; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 20px;">S</div>`}
                    </td>
                    <td class="header-title-cell">
                        <h1 class="clinic-title">${clinicName}</h1>
                        <p class="doc-subtitle">REGISTRO OFICIAL DE HISTORIA CLÍNICA</p>
                    </td>
                    <td class="header-logo-cell" style="text-align: right;">
                        ${epsLogo ? `<img src="${epsLogo}" class="logo-img" alt="Logo EPS" />` : ''}
                    </td>
                </tr>
            </table>

            <div class="patient-card">
                <div class="patient-grid">
                    <div class="patient-field">
                        <span class="field-label">Paciente</span>
                        <span class="field-value">${p.firstName} ${p.lastName}</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Identificación (C.C)</span>
                        <span class="field-value">${p.identifier}</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Género</span>
                        <span class="field-value">${p.gender === 'MALE' ? 'Masculino' : 'Femenino'}</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Edad / Nacimiento</span>
                        <span class="field-value">${getPatientAge(p.birthDate)} (${p.birthDate})</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Aseguradora (EPS)</span>
                        <span class="field-value uppercase">${p.epsId}</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Régimen</span>
                        <span class="field-value">${p.regime}</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Contacto Celular</span>
                        <span class="field-value">${p.phone || 'N/A'}</span>
                    </div>
                    <div class="patient-field">
                        <span class="field-label">Fecha Emisión</span>
                        <span class="field-value">${new Date().toLocaleDateString('es-CO')}</span>
                    </div>
                </div>
            </div>

            <div class="record-card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 2px solid #2563eb; padding-bottom: 8px;">
                    <span style="font-size: 13px; font-weight: 800; color: #1e3a8a; text-transform: uppercase;">${typeMeta.name}</span>
                    <span style="font-size: 10px; font-weight: 600; color: #64748b;">Fecha de Atención: ${formatDate(record.date)}</span>
                </div>

                <div style="margin-bottom: 12px;">
                    <span class="meta-badge">LOINC: ${typeMeta.loinc}</span>
                    <span class="meta-badge">CUPS: ${typeMeta.cups}</span>
                </div>

                <div class="record-section-title">Motivo de Consulta</div>
                <p class="record-section-content">${record.reason}</p>

                <div class="record-section-title">Enfermedad Actual / Anamnesis</div>
                <p class="record-section-content">${record.anamnesis}</p>

                <div class="record-section-title">Signos Vitales</div>
                <div class="vitals-bar">
                    <span class="vitals-item">Talla: <strong>${record.vitals.height || 'N/A'} cm</strong></span>
                    <span class="vitals-item">Peso: <strong>${record.vitals.weight || 'N/A'} kg</strong></span>
                    <span class="vitals-item">Frec. Cardíaca: <strong>${record.vitals.heartRate || 'N/A'} lpm</strong></span>
                    <span class="vitals-item">Pres. Arterial: <strong>${record.vitals.bloodPressure || 'N/A'} mmHg</strong></span>
                    <span class="vitals-item">Temperatura: <strong>${record.vitals.temperature || 'N/A'} °C</strong></span>
                </div>

                ${specializedHtml}

                <div class="record-section-title">Diagnóstico Principal (CIE-10)</div>
                <p class="record-section-content" style="font-weight: 750; color: #1e293b;">${getDiagnosticLabel(record.diagnosticCode)}</p>

                ${record.procedureCode ? `
                <div class="record-section-title">Procedimiento Realizado / Ordenado (CUPS)</div>
                <p class="record-section-content" style="font-weight: 750; color: #1e293b;">${getProcedureLabel(record.procedureCode)}</p>
                ` : ''}

                <div class="record-section-title">Plan de Manejo y Formulación</div>
                <p class="record-section-content" style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; font-family: monospace; font-size: 11px; color: #1e293b; line-height: 1.6;">${record.plan}</p>
            </div>

            <div class="signature-section">
                <div class="signature-box">
                    <span class="signature-title">${record.doctor}</span>
                    <br />Firma y Registro del Profesional
                </div>
                <div class="signature-box">
                    <span class="signature-title">${p.firstName} ${p.lastName}</span>
                    <br />Firma del Paciente / Acudiente
                </div>
            </div>

            \x3Cscript>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                    }, 500);
                };
            <\/script>
        </body>
        </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
};

onMounted(async () => {
    await loadPatients();
    const preselect = localStorage.getItem('salud_preselect_patient_id');
    if (preselect) {
        const found = patients.value.find((p) => p.identifier === preselect || p.id === preselect);
        if (found) {
            selectedPatient.value = found;
        }
        localStorage.removeItem('salud_preselect_patient_id');
    }
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Patient Search Sidebar -->
        <div class="col-span-12 lg:col-span-4">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
                <h3 class="font-extrabold text-slate-800 text-lg tracking-tight">Buscador Clínico</h3>

                <div>
                    <label class="block text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">Seleccione Paciente</label>
                    <Select v-model="selectedPatient" :options="patients" filter filterBy="identifier,firstName,lastName" placeholder="Buscar cédula o nombre..." class="w-full text-slate-800 bg-slate-50 border border-slate-300 rounded-xl text-xs">
                        <template #value="slotProps">
                            <div v-if="slotProps.value" class="flex items-center text-slate-700 font-semibold text-xs">
                                <span>{{ slotProps.value.firstName }} {{ slotProps.value.lastName }} ({{ slotProps.value.identifier }})</span>
                            </div>
                            <span v-else class="text-xs text-slate-400 font-semibold">
                                {{ slotProps.placeholder }}
                            </span>
                        </template>
                        <template #option="slotProps">
                            <div class="flex flex-col py-0.5">
                                <span class="font-bold text-slate-800 text-xs">{{ slotProps.option.firstName }} {{ slotProps.option.lastName }}</span>
                                <span class="text-[10px] text-slate-400 font-bold uppercase mt-0.5">CC: {{ slotProps.option.identifier }}</span>
                            </div>
                        </template>
                    </Select>
                </div>

                <div v-if="selectedPatient" class="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-150 space-y-3">
                    <div class="flex items-center justify-between pb-2 border-b border-slate-200">
                        <span class="text-sm font-bold text-slate-800">Datos Demográficos</span>
                        <Tag severity="info" :value="selectedPatient.gender === 'MALE' ? 'Masculino' : 'Femenino'" />
                    </div>

                    <div>
                        <span class="text-[10px] text-slate-450 block uppercase font-bold">Nombres y Apellidos</span>
                        <span class="text-sm font-bold text-slate-700">{{ selectedPatient.firstName }} {{ selectedPatient.lastName }}</span>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <span class="text-[10px] text-slate-450 block uppercase font-bold">Identificación</span>
                            <span class="text-xs font-mono font-bold text-slate-700">{{ selectedPatient.identifier }}</span>
                        </div>
                        <div>
                            <span class="text-[10px] text-slate-450 block uppercase font-bold">Edad</span>
                            <span class="text-xs font-semibold text-slate-700">{{ getPatientAge(selectedPatient.birthDate) }}</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <span class="text-[10px] text-slate-450 block uppercase font-bold">EPS</span>
                            <span class="text-xs font-bold text-slate-700 uppercase">{{ selectedPatient.epsId }}</span>
                        </div>
                        <div>
                            <span class="text-[10px] text-slate-450 block uppercase font-bold">Régimen</span>
                            <span class="text-xs font-semibold text-slate-700">{{ selectedPatient.regime }}</span>
                        </div>
                    </div>
                </div>

                <div v-else class="text-center py-12 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                    <i class="pi pi-search text-slate-350 text-3xl mb-2"></i>
                    <p class="text-slate-500 text-xs">Por favor seleccione un paciente de la lista para gestionar su historial médico.</p>
                </div>
            </div>
        </div>

        <!-- Consultation Form and Timeline -->
        <div class="col-span-12 lg:col-span-8 space-y-6">
            <div v-if="selectedPatient">
                <Tabs value="0">
                    <TabList class="bg-white border-b border-slate-200 p-2 rounded-t-2xl flex gap-4">
                        <Tab value="0" class="px-4 py-2 font-bold text-sm cursor-pointer rounded-lg hover:bg-slate-100" activeClass="bg-blue-600/10 text-blue-600"> Nueva Nota de Consulta </Tab>
                        <Tab value="1" class="px-4 py-2 font-bold text-sm cursor-pointer rounded-lg hover:bg-slate-100" activeClass="bg-blue-600/10 text-blue-600"> Historial Clínico ({{ recordsTimeline.length }}) </Tab>
                    </TabList>

                    <TabPanels class="bg-white border border-t-0 border-slate-200 p-6 rounded-b-2xl shadow-sm">
                        <!-- Panel 0: Create new record -->
                        <TabPanel value="0">
                            <form @submit.prevent="saveEncounter" class="space-y-4">
                                <div class="field">
                                    <label class="block text-sm font-semibold mb-1 text-slate-700">Tipo de Historia Clínica / Formato *</label>
                                    <select v-model="newRecord.historyType" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none text-xs font-semibold">
                                        <option v-for="t in historyTypes" :key="t.id" :value="t.id">{{ t.name }} (LOINC: {{ t.loinc }} | CUPS: {{ t.cups }})</option>
                                    </select>
                                </div>

                                <div class="field">
                                    <label class="block text-sm font-semibold mb-1 text-slate-700">Motivo de Consulta *</label>
                                    <InputText v-model="newRecord.reason" placeholder="Ej: Paciente asiste por cefalea intensa y visión borrosa..." class="w-full bg-transparent text-slate-800 border-slate-300 text-xs" />
                                </div>

                                <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-150">
                                    <div class="col-span-2 sm:col-span-5 text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Signos Vitales</div>

                                    <div>
                                        <label class="block text-[11px] text-slate-500 font-bold mb-1">Peso (kg)</label>
                                        <InputText v-model="newRecord.vitals.weight" placeholder="70" class="p-inputtext-sm bg-white border-slate-300 w-full text-center text-xs" />
                                    </div>
                                    <div>
                                        <label class="block text-[11px] text-slate-500 font-bold mb-1">Talla (cm)</label>
                                        <InputText v-model="newRecord.vitals.height" placeholder="170" class="p-inputtext-sm bg-white border-slate-300 w-full text-center text-xs" />
                                    </div>
                                    <div>
                                        <label class="block text-[11px] text-slate-500 font-bold mb-1">F. Cardíaca</label>
                                        <InputText v-model="newRecord.vitals.heartRate" placeholder="80" class="p-inputtext-sm bg-white border-slate-300 w-full text-center text-xs" />
                                    </div>
                                    <div>
                                        <label class="block text-[11px] text-slate-500 font-bold mb-1">P. Arterial</label>
                                        <InputText v-model="newRecord.vitals.bloodPressure" placeholder="120/80" class="p-inputtext-sm bg-white border-slate-300 w-full text-center text-xs" />
                                    </div>
                                    <div>
                                        <label class="block text-[11px] text-slate-500 font-bold mb-1">Temp (°C)</label>
                                        <InputText v-model="newRecord.vitals.temperature" placeholder="36.5" class="p-inputtext-sm bg-white border-slate-300 w-full text-center text-xs" />
                                    </div>
                                </div>

                                <!-- Specialized Fields Container -->
                                <div v-if="selectedHistoryType && selectedHistoryType.fields && selectedHistoryType.fields.length > 0" class="p-4 rounded-xl bg-slate-50 border border-slate-150 space-y-4">
                                    <div class="text-xs font-bold text-blue-600 uppercase tracking-wider">Valoración Especializada: {{ selectedHistoryType.name }}</div>
                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div v-for="field in selectedHistoryType.fields" :key="field.id" class="field" :class="field.type === 'textarea' ? 'md:col-span-2' : ''">
                                            <label :for="`spec-${field.id}`" class="block text-xs font-semibold mb-1 text-slate-650">{{ field.label }}</label>
                                            
                                            <input v-if="field.type === 'text'" :id="`spec-${field.id}`" type="text" v-model="newRecord.specialized[field.id]" :placeholder="field.placeholder" class="w-full bg-white text-slate-800 border border-slate-300 rounded-lg p-2.5 focus:outline-none focus:border-blue-500 text-xs" />
                                            
                                            <textarea v-else-if="field.type === 'textarea'" :id="`spec-${field.id}`" v-model="newRecord.specialized[field.id]" :placeholder="field.placeholder" rows="3" class="w-full bg-white text-slate-800 border border-slate-300 rounded-lg p-2.5 focus:outline-none focus:border-blue-500 text-xs"></textarea>
                                            
                                            <select v-else-if="field.type === 'select'" :id="`spec-${field.id}`" v-model="newRecord.specialized[field.id]" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:outline-none focus:border-blue-500 text-xs">
                                                <option value="">-- Seleccionar --</option>
                                                <option v-for="opt in field.options" :key="opt" :value="opt">{{ opt }}</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div class="field">
                                    <label class="block text-sm font-semibold mb-1 text-slate-700">Enfermedad Actual / Anamnesis *</label>
                                    <Textarea
                                        v-model="newRecord.anamnesis"
                                        rows="4"
                                        placeholder="Describa los síntomas relatados por el paciente, evolución cronológica y hallazgos en la exploración..."
                                        class="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                                    />
                                </div>

                                <div class="field">
                                    <label class="block text-sm font-semibold mb-1 text-slate-700">Diagnóstico Principal (Codificación CIE-10)</label>
                                    <select v-model="newRecord.diagnosticCode" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none text-xs">
                                        <option v-for="d in commonDiagnostics" :key="d.code" :value="d.code">{{ d.label }}</option>
                                    </select>
                                </div>

                                <div class="field">
                                    <label class="block text-sm font-semibold mb-1 text-slate-700">Procedimiento Principal Realizado / Ordenado (CUPS)</label>
                                    <select v-model="newRecord.procedureCode" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none text-xs">
                                        <option value="">-- Ninguno / Solo Evolución Médica --</option>
                                        <option v-for="p in commonProcedures" :key="p.code" :value="p.code">{{ p.label }}</option>
                                    </select>
                                </div>

                                <div class="field">
                                    <label class="block text-sm font-semibold mb-1 text-slate-700">Plan de Manejo y Formulación *</label>
                                    <Textarea
                                        v-model="newRecord.plan"
                                        rows="4"
                                        placeholder="Receta médica, exámenes solicitados e instrucciones generales de tratamiento..."
                                        class="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                                    />
                                </div>

                                <div class="flex justify-end pt-3">
                                    <Button type="submit" label="Guardar Consulta en Historia" icon="pi pi-save" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 px-5 text-white font-bold rounded-xl shadow-sm text-xs" :loading="savingRecord" />
                                </div>
                            </form>
                        </TabPanel>

                        <!-- Panel 1: Timeline -->
                        <TabPanel value="1">
                            <div class="relative pl-6 border-l-2 border-slate-200 space-y-8">
                                <div v-for="item in recordsTimeline" :key="item.date" class="relative">
                                    <!-- Bullet indicator -->
                                    <span class="absolute -left-[31px] top-1.5 w-4 h-4 bg-blue-600 border-2 border-white rounded-full flex items-center justify-center"></span>

                                    <div class="p-5 rounded-2xl bg-slate-50 border border-slate-150 shadow-xs">
                                        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                                            <span class="text-xs font-bold text-slate-400">{{ formatDate(item.date) }}</span>
                                            <div class="flex flex-wrap items-center gap-2">
                                                <span class="text-[10px] font-bold bg-slate-100 text-slate-650 px-2 py-0.5 rounded border border-slate-200 uppercase">
                                                    {{ getHistoryTypeName(item.historyType) }}
                                                </span>
                                                <span class="text-xs font-bold text-blue-700 bg-blue-600/10 px-2 py-0.5 rounded">{{ item.doctor }}</span>
                                                <Button icon="pi pi-file-pdf" class="p-button-text p-button-danger p-button-sm p-0 w-8 h-8 rounded-full hover:bg-red-50 text-red-500" title="Exportar PDF" @click="exportToPDF(item)" />
                                            </div>
                                        </div>

                                        <div class="space-y-3">
                                            <div>
                                                <h4 class="text-sm font-extrabold text-slate-800">{{ item.reason }}</h4>
                                                <p class="text-xs text-slate-650 mt-1 leading-relaxed">{{ item.anamnesis }}</p>
                                            </div>

                                            <div class="flex flex-wrap gap-2 py-2 border-t border-b border-slate-200 text-[10px] font-mono text-slate-500">
                                                <span v-if="item.vitals.weight"
                                                    >PA: <strong>{{ item.vitals.bloodPressure }} mmHg</strong></span
                                                >
                                                <span v-if="item.vitals.weight"
                                                    >FC: <strong>{{ item.vitals.heartRate }} lpm</strong></span
                                                >
                                                <span v-if="item.vitals.weight"
                                                    >Peso: <strong>{{ item.vitals.weight }} kg</strong></span
                                                >
                                                <span v-if="item.vitals.weight"
                                                    >Temp: <strong>{{ item.vitals.temperature }} °C</strong></span
                                                >
                                            </div>

                                            <!-- Specialized fields in timeline -->
                                            <div v-if="item.specialized && Object.keys(item.specialized).length > 0" class="bg-slate-100/60 p-3 rounded-xl border border-slate-200/50 space-y-2 mt-2">
                                                <div class="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Valoración Especializada</div>
                                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                                    <div v-for="(val, key) in item.specialized" :key="key" class="flex flex-col">
                                                        <span class="text-[10px] text-slate-400 font-bold uppercase">{{ getFieldLabel(item.historyType, key) }}</span>
                                                        <span class="font-semibold text-slate-700">{{ val || 'N/A' }}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div>
                                                <span class="text-[10px] text-slate-450 uppercase font-bold">Diagnóstico</span>
                                                <p class="text-xs font-extrabold text-slate-700 mt-0.5">{{ getDiagnosticLabel(item.diagnosticCode) }}</p>
                                            </div>

                                            <div v-if="item.procedureCode">
                                                <span class="text-[10px] text-slate-450 uppercase font-bold">Procedimiento Realizado / Ordenado (CUPS)</span>
                                                <p class="text-xs font-bold text-slate-750 mt-0.5">{{ getProcedureLabel(item.procedureCode) }}</p>
                                            </div>

                                            <div>
                                                <span class="text-[10px] text-slate-450 uppercase font-bold">Tratamiento y Plan</span>
                                                <p class="text-xs text-slate-700 bg-white border border-slate-200 p-2.5 rounded-lg mt-1 font-mono leading-relaxed">{{ item.plan }}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div v-if="recordsTimeline.length === 0" class="text-center py-20 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                <i class="pi pi-history text-slate-350 text-3xl mb-3"></i>
                                <p class="text-slate-500 text-sm">Este paciente no registra antecedentes o consultas médicas en el sistema.</p>
                            </div>
                        </TabPanel>
                    </TabPanels>
                </Tabs>
            </div>

            <div v-else class="bg-white p-8 rounded-2xl border border-slate-200 text-center py-32 shadow-sm">
                <div class="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i class="pi pi-folder-open text-slate-400 text-3xl"></i>
                </div>
                <h3 class="text-lg font-bold text-slate-750">Historia Clínica</h3>
                <p class="text-slate-500 text-sm max-w-sm mx-auto mt-2 font-medium">Por favor selecciona un paciente en el menú izquierdo para iniciar una nueva consulta o visualizar su historial cronológico.</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-slate-750 {
    color: #334155;
}
.text-slate-650 {
    color: #475569;
}
.text-slate-450 {
    color: #64748b;
}
.border-slate-150 {
    border-color: #f1f5f9;
}
</style>
