"""
seed_knowledge.py – Builds a rich EV knowledge base from embedded text data
and indexes it into the FAISS vector store.

Usage:
    python seed_knowledge.py
"""

import os
from langchain_core.documents import Document
from utils.embedder import get_embeddings
from utils.vectorstore import create_vectorstore, save_vectorstore
from utils.splitter import split_docs
from config import EMBEDDING_MODEL, DB_PATH

EV_KNOWLEDGE = [
    # ─── DTCs ─────────────────────────────────────────────────────────────────
    Document(page_content="""
DTC P0A7D – Battery Pack Coolant Flow Restriction
Source: OEM Service Manual v14 | Page: 429 | System: Thermal Management

ROOT CAUSE:
Fault code P0A7D indicates that coolant flow through the high-voltage battery pack has dropped
below the minimum operational threshold. The primary causes are:
  1. Coolant Pump 2 (Aux Pump) failure or reduced duty cycle
  2. Kinked or blocked coolant line near the high-voltage manifold (connector C1447)
  3. Air pocket / bubble trapped in the coolant loop
  4. Coolant reservoir level critically low

SAFETY WARNING [HIGH-VOLTAGE]:
Before proceeding, follow HV isolation protocol. Wear PPE (HV gloves rated ≥1000V,
face shield). Confirm 12V isolation, then verify orange HV connector is disengaged.

REMEDIATION STEPS:
  1. Read live data: confirm pump PWM duty (should be ≥85% at full demand)
  2. Inspect coolant lines from reservoir to battery manifold for kinks
  3. Check coolant pump 2 motor resistance (spec: 0.8–1.2 Ω between pins A and B)
  4. Bleed the coolant loop using the BMS service menu > "Thermal Bleed Cycle"
  5. Refill with OAT-compatible coolant; do NOT mix coolant types
  6. Clear DTC and perform thermal verification drive cycle ≥20 min
  7. If fault persists, replace Battery Thermal Management Pump (Part: BTP-008-REV3)

RELATED CODES: P0A7B (pump circuit low), P0A7C (pump circuit high), P1AAB (thermal runaway pre-warning)
""", metadata={"source": "OEM Service Manual v14", "page": 429, "category": "dtc"}),

    Document(page_content="""
DTC P0AA6 – Hybrid / EV Battery Voltage System Isolation Fault
Source: OEM Service Manual v14 | Page: 312 | System: High-Voltage Safety

ROOT CAUSE:
P0AA6 triggers when the isolation monitor detects that the insulation resistance between
the high-voltage bus and vehicle chassis has dropped below 100 kΩ. This is a critical
safety fault that immediately limits tractive force.

CRITICAL SAFETY WARNING:
This code may indicate active HV leakage. Do NOT touch the orange HV harness or connectors
without full HV PPE and confirmed service disconnect removal. Risk of electrocution.

REMEDIATION STEPS:
  1. Install HV service disconnect (Manual Service Disconnect – MSD)
  2. Use ISO tester to verify isolation: HV+ to chassis, HV- to chassis (spec: >500 kΩ)
  3. Visually inspect HV wiring harness for chafing, pinching, or water ingress
  4. Check inverter housing for coolant or moisture intrusion
  5. Disconnect subsystems one-by-one to isolate fault: inverter → motor → DCDC → charger
  6. Replace compromised harness section using shielded EMC-rated HV cable minimum AWG# 2/0
  7. Reinspect after repair; verify isolation >1 MΩ before reconnecting

RELATED CODES: P0A78, P0A80 (cell open circuit), B1AC1 (crash sensor triggered HV cutoff)
""", metadata={"source": "OEM Service Manual v14", "page": 312, "category": "dtc"}),

    Document(page_content="""
DTC P0C6B – Electric Motor Position Sensor Circuit
Source: OEM Service Manual v14 | Page: 518 | System: Motor Control

ROOT CAUSE:
P0C6B indicates the Vehicle Control Unit (VCU) cannot reliably read the resolver or
Hall-effect position sensor on the primary traction motor. This results in rough torque
delivery, reduced motor efficiency, and possible loss of drive.

REMEDIATION STEPS:
  1. Check resolver wiring harness continuity: pins R1/R2 (excitation), S1/S2/S3/S4 (signal)
     Spec resistance: R1–R2 = 20–35 Ω; S1–S3 = 40–60 Ω
  2. Inspect resolver connector for fretting corrosion – clean with electrical contact spray
  3. Use oscilloscope: excitation frequency should be 10 kHz ±2%; signal amplitude 3.5–4.5 Vpp
  4. Check motor controller firmware version – versions prior to v1.8.4 have known resolver
     offset miscalibration; update via OTA or service tool
  5. Perform resolver calibration in VCU service menu: Settings > Motor Cal > Resolver Offset
  6. If fault persists, resolver replacement required (Part: RSV-M2-440)

RELATED CODES: P0C73 (resolver circuit range), P1C8A (over-temperature motor stator)
""", metadata={"source": "OEM Service Manual v14", "page": 518, "category": "dtc"}),

    Document(page_content="""
DTC P1ECB – On-Board Charger Communication Lost
Source: OEM Service Manual v14 | Page: 645 | System: AC Charging

ROOT CAUSE:
P1ECB occurs when the Vehicle Control Unit loses CAN communication with the On-Board
Charger (OBC) module during or after an AC charge session. This prevents Level 1/Level 2
AC charging. DC fast charging via CCS/CHAdeMO may be unaffected.

REMEDIATION STEPS:
  1. Check CAN bus termination between OBC and VCU: measure resistance between CAN-H and CAN-L
     with ignition off; expected 60 Ω (two 120 Ω terminators in parallel)
  2. Inspect connector C0882 at OBC for corrosion or backed-out pins
  3. Verify OBC supply voltage: 12V standby pin must be ≥11.8V during attempted charge
  4. Read OBC internal fault log via J1939 diagnostics; check for overcurrent or PFC fault flags
  5. Reflash OBC firmware to latest version using factory diagnostic tool
  6. If all above pass and fault remains, replace OBC (Part: OBC-AC-22KW-B)

RELATED CODES: P1EC2 (OBC over-temperature), P1ED5 (pilot signal fault), U0100 (VCU timeout)
""", metadata={"source": "OEM Service Manual v14", "page": 645, "category": "dtc"}),

    Document(page_content="""
DTC BMS_001 – Replace Hybrid/EV Battery Pack. Cell capacity mismatch.
Source: OEM Service Manual v15 | Page: 112 | System: Battery Management

ROOT CAUSE:
BMS_001 triggers when the cell capacity mismatch exceeds the allowable threshold, indicating one or more cells have degraded significantly compared to the rest of the pack.

REMEDIATION STEPS:
  1. Perform a full charge/discharge cycle to recalibrate the BMS SoC estimation.
  2. Read individual cell voltages using the diagnostic tool.
  3. If voltage delta > 50mV at rest, replace the affected battery module or the entire pack depending on pack architecture.
""", metadata={"source": "OEM Service Manual v15", "page": 112, "category": "dtc"}),

    Document(page_content="""
DTC BMS_002 – BMS Isolation Fault Detected. Check HV harnesses.
Source: OEM Service Manual v15 | Page: 114 | System: Battery Management

ROOT CAUSE:
BMS_002 indicates an isolation fault specifically detected by the BMS, often due to coolant leaks inside the battery pack or damaged HV harness insulation.

REMEDIATION STEPS:
  1. Isolate the HV system using the manual service disconnect.
  2. Test isolation resistance of the HV harnesses.
  3. Inspect the battery pack enclosure for physical damage or coolant ingress.
""", metadata={"source": "OEM Service Manual v15", "page": 114, "category": "dtc"}),

    Document(page_content="""
DTC CHG_001 – OBC Over Temperature. Derating AC charge power.
Source: OEM Service Manual v15 | Page: 201 | System: Charging

ROOT CAUSE:
CHG_001 triggers when the On-Board Charger (OBC) internal temperature exceeds safe operating limits, leading to a reduction in charging power to prevent hardware damage.

REMEDIATION STEPS:
  1. Check OBC coolant loop for blockages or low flow rate.
  2. Verify the auxiliary coolant pump is operating correctly.
  3. Inspect the thermal interface material on the OBC casing.
""", metadata={"source": "OEM Service Manual v15", "page": 201, "category": "dtc"}),

    Document(page_content="""
DTC CHG_002 – Pilot Signal Fault. AC charging session aborted.
Source: OEM Service Manual v15 | Page: 205 | System: Charging

ROOT CAUSE:
CHG_002 occurs when the Control Pilot (CP) signal from the EVSE is lost or out of spec, causing the OBC to abort the AC charging session.

REMEDIATION STEPS:
  1. Inspect the vehicle charge port pins for dirt or corrosion.
  2. Try a different AC charging station or EVSE.
  3. Check the wiring harness between the charge port and the OBC.
""", metadata={"source": "OEM Service Manual v15", "page": 205, "category": "dtc"}),

    Document(page_content="""
DTC MOT_001 – Motor Position Sensor Circuit Range/Performance.
Source: OEM Service Manual v15 | Page: 310 | System: Powertrain

ROOT CAUSE:
MOT_001 indicates the resolver or position sensor signal is outside the expected range, potentially due to electrical noise, poor connection, or sensor failure.

REMEDIATION STEPS:
  1. Check the resolver wiring harness for continuity and shielding integrity.
  2. Clean the connector contacts at the motor and inverter.
  3. Perform a resolver offset calibration procedure.
""", metadata={"source": "OEM Service Manual v15", "page": 310, "category": "dtc"}),

    Document(page_content="""
DTC MOT_002 – Motor Stator Over-Temperature. Limiting torque.
Source: OEM Service Manual v15 | Page: 315 | System: Powertrain

ROOT CAUSE:
MOT_002 triggers when the motor stator temperature sensor reports a value exceeding the safe threshold, causing the VCU to derate torque output to prevent permanent demagnetization.

REMEDIATION STEPS:
  1. Check the motor coolant flow rate and temperature.
  2. Inspect the radiator and cooling fans for blockages.
  3. Verify the accuracy of the stator temperature sensor resistance.
""", metadata={"source": "OEM Service Manual v15", "page": 315, "category": "dtc"}),

    Document(page_content="""
DTC CAN_001 – Lost Communication with Vehicle Control Unit (VCU).
Source: OEM Service Manual v15 | Page: 405 | System: Communications

ROOT CAUSE:
CAN_001 occurs when a node on the CAN bus fails to receive expected messages from the VCU within the timeout period.

REMEDIATION STEPS:
  1. Check the 12V power supply and ground to the VCU.
  2. Verify CAN bus termination resistance (60 ohms).
  3. Inspect the CAN harness for shorts or open circuits.
""", metadata={"source": "OEM Service Manual v15", "page": 405, "category": "dtc"}),

    Document(page_content="""
DTC CAN_002 – CAN Bus Off error. Multiple nodes failing to respond.
Source: OEM Service Manual v15 | Page: 410 | System: Communications

ROOT CAUSE:
CAN_002 indicates a severe physical layer fault on the CAN bus, causing nodes to go into a 'Bus Off' state to prevent network disruption.

REMEDIATION STEPS:
  1. Disconnect nodes one by one to identify the faulty device bringing down the bus.
  2. Look for shorts to ground, power, or between CAN-H and CAN-L.
  3. Check for water ingress in main harness connectors.
""", metadata={"source": "OEM Service Manual v15", "page": 410, "category": "dtc"}),

    Document(page_content="""
DTC SAF_001 – Crash Sensor Triggered. High Voltage Cutoff Activated.
Source: OEM Service Manual v15 | Page: 501 | System: Safety

ROOT CAUSE:
SAF_001 is logged when the airbag control module detects a significant impact and commands the BMS to immediately open the HV contactors.

REMEDIATION STEPS:
  1. Perform a thorough physical inspection of the vehicle structure and HV components.
  2. The HV system cannot be reactivated until the crash event is cleared via the OEM diagnostic tool.
  3. Verify the integrity of the pyrotechnic fuse if equipped.
""", metadata={"source": "OEM Service Manual v15", "page": 501, "category": "dtc"}),

    Document(page_content="""
DTC SAF_002 – High Voltage Isolation Fault. Immediate service required.
Source: OEM Service Manual v15 | Page: 505 | System: Safety

ROOT CAUSE:
SAF_002 is a critical safety fault indicating a breakdown in electrical insulation between the high voltage system and the vehicle chassis.

REMEDIATION STEPS:
  1. Do NOT operate the vehicle. Wear appropriate HV PPE.
  2. Use a megohmmeter to isolate the fault by testing individual HV components (AC compressor, heater, inverter, battery).
  3. Inspect HV cables for chafing or damage.
""", metadata={"source": "OEM Service Manual v15", "page": 505, "category": "dtc"}),

    Document(page_content="""
DTC INV_001 – Inverter Phase Overcurrent Detected. Check IGBT modules.
Source: OEM Service Manual v15 | Page: 601 | System: Powertrain

ROOT CAUSE:
INV_001 triggers when the current sensor on one of the motor phases detects a current spike beyond the maximum rating of the IGBT modules.

REMEDIATION STEPS:
  1. Check the motor windings for phase-to-phase or phase-to-ground shorts.
  2. Inspect the inverter internal components if serviceable.
  3. Replace the inverter if a hardware short is confirmed.
""", metadata={"source": "OEM Service Manual v15", "page": 601, "category": "dtc"}),

    Document(page_content="""
DTC INV_002 – Inverter Cooling Flow Rate Low. Temperature rising.
Source: OEM Service Manual v15 | Page: 605 | System: Powertrain

ROOT CAUSE:
INV_002 occurs when the flow sensor in the inverter cooling loop detects insufficient coolant flow, which will quickly lead to inverter over-temperature.

REMEDIATION STEPS:
  1. Check the auxiliary coolant pump operation and PWM duty cycle.
  2. Bleed the cooling system to remove air pockets.
  3. Inspect the coolant lines for kinks or restrictions.
""", metadata={"source": "OEM Service Manual v15", "page": 605, "category": "dtc"}),

    # ─── Generalized Prefix Rules ──────────────────────────────────────────────
    Document(page_content="""
General Diagnostic Guide for BMS_ Codes (e.g. BMS_001, BMS_201, BMS_999)
Source: OEM Service Manual v15 | Page: 100 | System: Battery Management

For any unspecified Diagnostic Trouble Code starting with the prefix "BMS_", the fault is isolated to the Battery Management System.
GENERAL ROOT CAUSES: Cell imbalance, communication failure within the daisy-chain, thermal anomalies, or isolation breakdown.
GENERAL REMEDIATION STEPS:
  1. Perform a full diagnostic sweep of the BMS module.
  2. Isolate the High Voltage (HV) system and wear appropriate PPE.
  3. Verify cell voltage delta and pack temperature.
""", metadata={"source": "OEM Service Manual v15", "page": 100, "category": "dtc"}),

    Document(page_content="""
General Diagnostic Guide for CHG_ Codes (e.g. CHG_001, CHG_201, CHG_999)
Source: OEM Service Manual v15 | Page: 200 | System: Charging

For any unspecified Diagnostic Trouble Code starting with the prefix "CHG_", the fault is isolated to the Charging System (OBC or EVSE handshake).
GENERAL ROOT CAUSES: Control Pilot signal disruption, OBC over-temperature, AC input voltage out of bounds.
GENERAL REMEDIATION STEPS:
  1. Inspect charge port pins and EVSE connector.
  2. Verify OBC cooling loop integrity.
  3. Attempt charging on a different Level 2 or DCFC station.
""", metadata={"source": "OEM Service Manual v15", "page": 200, "category": "dtc"}),

    Document(page_content="""
General Diagnostic Guide for MOT_ Codes (e.g. MOT_001, MOT_201, MOT_999)
Source: OEM Service Manual v15 | Page: 300 | System: Powertrain

For any unspecified Diagnostic Trouble Code starting with the prefix "MOT_", the fault is isolated to the Traction Motor.
GENERAL ROOT CAUSES: Stator over-temperature, resolver signal distortion, bearing wear.
GENERAL REMEDIATION STEPS:
  1. Inspect motor coolant flow.
  2. Verify resolver connections and perform calibration.
  3. Test stator winding resistance.
""", metadata={"source": "OEM Service Manual v15", "page": 300, "category": "dtc"}),

    Document(page_content="""
General Diagnostic Guide for CAN_ Codes (e.g. CAN_001, CAN_201, CAN_999)
Source: OEM Service Manual v15 | Page: 400 | System: Communications

For any unspecified Diagnostic Trouble Code starting with the prefix "CAN_", the fault is isolated to the Vehicle Communications Network.
GENERAL ROOT CAUSES: CAN bus off state, node timeout, wiring harness short/open.
GENERAL REMEDIATION STEPS:
  1. Test CAN bus termination resistance (should be 60 ohms).
  2. Disconnect nodes one by one to isolate the faulty module.
  3. Check 12V system voltage stability.
""", metadata={"source": "OEM Service Manual v15", "page": 400, "category": "dtc"}),

    Document(page_content="""
General Diagnostic Guide for SAF_ Codes (e.g. SAF_001, SAF_201, SAF_999)
Source: OEM Service Manual v15 | Page: 500 | System: Safety

For any unspecified Diagnostic Trouble Code starting with the prefix "SAF_", the fault is a Critical Safety Event.
GENERAL ROOT CAUSES: HV isolation breakdown, crash sensor deployment, interlock loop open.
GENERAL REMEDIATION STEPS:
  1. DO NOT OPERATE VEHICLE. Establish HV isolation immediately.
  2. Perform full mega-ohm meter tests on all HV components.
  3. Reset crash event data via OEM tool if physical inspection passes.
""", metadata={"source": "OEM Service Manual v15", "page": 500, "category": "dtc"}),

    Document(page_content="""
General Diagnostic Guide for INV_ Codes (e.g. INV_001, INV_201, INV_999)
Source: OEM Service Manual v15 | Page: 600 | System: Powertrain

For any unspecified Diagnostic Trouble Code starting with the prefix "INV_", the fault is isolated to the Inverter/Motor Controller.
GENERAL ROOT CAUSES: Phase overcurrent, IGBT thermal limit reached, gate driver failure.
GENERAL REMEDIATION STEPS:
  1. Check inverter cooling system flow and temperature.
  2. Verify DC link capacitor integrity and HV input voltage.
  3. Check motor windings for shorts.
""", metadata={"source": "OEM Service Manual v15", "page": 600, "category": "dtc"}),

    # ─── Battery System ────────────────────────────────────────────────────────
    Document(page_content="""
Battery Management System (BMS) – Architecture & Fault Modes
Source: EV Technical Reference Guide | Page: 88 | System: BMS

ARCHITECTURE:
The Battery Management System monitors and controls every individual cell in the pack.
It operates on a hierarchical topology:
  - Cell Level: Voltage sensing (±1 mV accuracy), temperature (NTC thermistors per module)
  - Module Level: Balancing controller (passive / active topology)
  - Pack Level: State-of-Charge (SoC) estimator using Kalman filter; State-of-Health (SoH)
  - Communication: Isolated CAN or daisy-chained LIN bus per manufacturer spec

KEY THRESHOLDS (reference; consult vehicle-specific values):
  - Maximum cell voltage: 4.20 V (NMC); 3.65 V (LFP)
  - Minimum cell voltage: 2.80 V (NMC); 2.50 V (LFP)
  - Max charge temperature: 45°C
  - Min charge temperature: 0°C (heating required below this)
  - Max discharge temperature: 60°C
  - Cell imbalance alert: >20 mV delta across pack

COMMON FAULT MODES:
  1. Cell over-voltage: usually caused by balancing circuit failure
  2. Thermal runaway pre-cursor: rapid temperature rise >2°C/min in single module
  3. SoC estimation drift: recalibrate via full charge/discharge cycle
  4. Communication loss: inspect isolation amplifier IC on BMS PCB

RELATED DTCs: P0A80, P0A7A, P1B00, P1AAB
""", metadata={"source": "EV Technical Reference Guide", "page": 88, "category": "battery"}),

    Document(page_content="""
Cell Balancing Strategies – Passive and Active
Source: EV Technical Reference Guide | Page: 102 | System: BMS

PASSIVE BALANCING:
- Dissipates excess energy as heat through bleed resistors
- Simpler, lower cost, slower (typically 50–200 mA bleed current)
- Suitable for small packs or fleet vehicles with frequent charge cycles
- Risk: heat generation can mask thermal issues; ensure adequate ventilation

ACTIVE BALANCING:
- Transfers energy from high-SoC cells to low-SoC cells using inductors or capacitors
- 90–95% transfer efficiency; significantly faster convergence
- Preferred for large packs (>60 kWh) and high-performance vehicles
- Fault modes: inductor saturation (>5 A peak), MOSFET degradation at high temperatures

IMBALANCE DIAGNOSIS:
  1. Connect BMS diagnostic tool; read per-cell voltage in 10-second intervals
  2. Flag any cell showing >15 mV deviation from pack average at rest (2+ hours)
  3. A persistently high cell indicates reduced capacity (capacity mismatch)
  4. A persistently low cell may indicate dendrite formation or separator damage
  5. Perform incremental capacity analysis (ICA) to distinguish capacity loss vs resistance rise

ACTION:
  - Imbalance <20 mV: monitor; schedule balancing service at next opportunity
  - Imbalance 20–50 mV: out-of-spec; replace BMS balancing module
  - Imbalance >50 mV: replace affected module(s); pack safety inspection required
""", metadata={"source": "EV Technical Reference Guide", "page": 102, "category": "battery"}),

    # ─── Thermal Management ────────────────────────────────────────────────────
    Document(page_content="""
Thermal Management System – Overview & Service Procedures
Source: OEM Service Manual v14 | Page: 401 | System: Thermal Management

SYSTEM OVERVIEW:
The thermal management system maintains battery pack temperature between 20–35°C for
optimal charge/discharge performance and longevity. It consists of:
  - Chiller circuit (refrigerant-based or glycol heat exchanger with HVAC)
  - Heater circuit (PTC heater for cold climate pre-conditioning)
  - Pump 1: primary coolant loop (battery ↔ chiller)
  - Pump 2: secondary / auxiliary loop (motor ↔ inverter)
  - 3-way valve: directs coolant to chiller or heater path
  - Sensors: T1 (battery inlet), T2 (battery outlet), T3 (motor), T4 (ambient)

RECOMMENDED COOLANT:
  Use only HOAT (Hybrid Organic Acid Technology) coolant, 50/50 mix with deionized water.
  Replacement interval: 5 years or 150,000 km, whichever comes first.
  DO NOT use standard green antifreeze – silicates damage aluminum cooling plates.

ANNUAL SERVICE PROCEDURE:
  1. Drain coolant using vacuum extractor via service port (top of reservoir)
  2. Flush with fresh deionized water; run pump for 5 min at low speed
  3. Drain and refill with correct coolant to MAX mark
  4. Run BMS "Thermal Bleed" cycle 3× to purge air pockets
  5. Check pump 1 and 2 current draw (spec: Pump 1: 4–6A; Pump 2: 2–4A at 12V)
  6. Inspect radiator for scale buildup; clean with pH-neutral flush if needed
""", metadata={"source": "OEM Service Manual v14", "page": 401, "category": "thermal"}),

    # ─── Charging ─────────────────────────────────────────────────────────────
    Document(page_content="""
DC Fast Charging – CCS / CHAdeMO / NACS Protocol Reference
Source: EV Charging Systems Manual | Page: 55 | System: DC Charging

CCS (Combined Charging System) – SAE J1772 / IEC 62196-3:
  - Maximum power: up to 350 kW (current gen hardware limited to 150–250 kW)
  - Communication: PLC (Power Line Communication) over pilot line
  - Handshake: EVCC → SECC via ISO 15118 protocol
  - Common faults: CP line voltage drop >0.5V → station handshake fail (GFI check)
  - Contactor precharge required before closing HV relays (pre-charge resistor 50 Ω)

CHAdeMO (IEC 62196-6):
  - Max power: 100 kW (legacy); CHAdeMO 3.0 up to 900 kW (vehicle-side still limited)
  - Communication: CAN bus over pins 5 & 6 on vehicle inlet
  - Vehicle sends target voltage / current; charger regulates to match
  - Fault: if CAN not established within 500 ms, session aborted

NACS (North American Charging Standard / SAE J3400):
  - Adopted by major OEMs from 2025 onwards
  - Same physical connector also handles Level 2 AC (1.4–19.2 kW) and DC fast charging
  - PLC-based communication same as CCS

GENERAL FAST CHARGE FAULT STEPS:
  1. Check inlet connector temperature (max 65°C; thermistor reading via scan tool)
  2. Verify target charge voltage matches pack SoC curve (do NOT charge beyond max cell V)
  3. Isolate fault to charger vs vehicle: try different station
  4. Read EVCC session log: error codes 0x0A (comm loss), 0x1F (V mismatch), 0x22 (timeout)
  5. Inspect inlet pins for carbon scoring or bent contacts (replace inlet if scored)
""", metadata={"source": "EV Charging Systems Manual", "page": 55, "category": "charging"}),

    # ─── Motor / Inverter ──────────────────────────────────────────────────────
    Document(page_content="""
Traction Motor & Inverter Diagnostics
Source: OEM Service Manual v14 | Page: 510 | System: Powertrain

MOTOR TYPES COVERED:
  - PMSM (Permanent Magnet Synchronous Motor) – most common in passenger EVs
  - IM (Induction Motor) – used in some earlier platforms

INVERTER FUNCTION:
Converts DC from battery pack to variable-frequency 3-phase AC for motor control.
Key components: IGBT or SiC MOSFET switches, gate driver ICs, DC link capacitor, current sensors.

COMMON INVERTER FAULTS:
  1. Desaturation fault (DESAT): IGBT under overcurrent condition
     → Check motor stator for winding short; phase-to-phase resistance spec: <0.1 Ω delta
  2. DC link over-voltage: regenerative braking energy not absorbed
     → Verify braking resistor (if equipped) or check regen calibration
  3. Gate driver supply fault: 15V/-8V rail failure → logic-level MOSFET switching fails
     → Measure gate driver supply; replace inverter control PCB if out of spec
  4. Over-temperature (OT): inverter junction temp >150°C (IGBT) or >175°C (SiC)
     → Inspect thermal interface material (replace every 3 years or if delaminated)
     → Verify coolant flow through inverter cold plate (min 8 L/min at full load)

MOTOR INSULATION TEST:
  With HV disconnected, measure winding insulation to stator housing:
  - Spec: >100 MΩ at 500V DC test voltage
  - If <1 MΩ: motor requires replacement; indicates moisture or winding fault
""", metadata={"source": "OEM Service Manual v14", "page": 510, "category": "powertrain"}),

    # ─── Firmware / Software ──────────────────────────────────────────────────
    Document(page_content="""
ECU Firmware Update Procedures
Source: EV Software Service Bulletin SB-2025-004 | Page: 3 | System: Software

AFFECTED ECUS:
  - BMS ECU (Battery Management System)
  - VCU (Vehicle Control Unit)
  - OBC (On-Board Charger)
  - MCU (Motor Control Unit)
  - DCDC Converter Controller

BEFORE UPDATE CHECKLIST:
  1. Ensure 12V battery is fully charged (>12.5V); use battery maintainer during flash
  2. Disable any scheduled charging sessions (prevents wake cycle during flash)
  3. Have factory diagnostic tool connected via OBD-II port (DoIP over Ethernet preferred)
  4. Note current firmware versions: VCU Settings → About → ECU Info
  5. Backup current ECU parameters (calibration values, trip data) before flashing

UPDATE PROCEDURE:
  1. Download verified firmware package from OEM portal (SHA-256 checksum must match)
  2. Launch Flash Tool → Select ECU → Upload package → Verify checksum automatically
  3. Tool will initiate programming session; do NOT disconnect during operation
  4. ECU reboots; tool reads back programmed version to confirm match
  5. Perform post-flash initialization: clear all DTCs; run readiness drive cycle

ROLLBACK:
  Rollback is only possible within the same major version (e.g., 2025.x → 2025.x-1).
  Downgrading across major versions is disabled by cryptographic signing policy.

KNOWN BUG – Firmware < 2025.10.4:
  BMS Node 4 CAN sync failure under high thermal load. Symptom: intermittent P0A7D.
  Fix: update to 2025.10.4 or later. See SB-2025-004.
""", metadata={"source": "EV Software Service Bulletin SB-2025-004", "page": 3, "category": "software"}),
]


def main():
    print(f"[1/3] Loading embedding model: all-MiniLM-L6-v2")
    embeddings = get_embeddings(EMBEDDING_MODEL)

    print(f"[2/3] Splitting {len(EV_KNOWLEDGE)} documents ...")
    chunks = split_docs(EV_KNOWLEDGE)
    print(f"      Created {len(chunks)} chunks.")

    print(f"[3/3] Creating & saving FAISS index to: {DB_PATH}")
    db = create_vectorstore(chunks, embeddings)
    save_vectorstore(db, DB_PATH)

    print(f"\n[OK] Knowledge base seeded successfully! {len(chunks)} chunks indexed.")


if __name__ == "__main__":
    main()
