// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/// @title VestingVault — Token vesting with cliff, revocation, and admin controls
/// @notice Manages vesting schedules for native DOT on Polkadot Hub (pallet-revive/PVM)
/// @dev Designed as a reference implementation for features missing from Polkadot's native vesting pallet
contract VestingVault is AccessControl, ReentrancyGuard, Pausable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    struct VestingSchedule {
        address beneficiary;
        uint256 totalAmount;
        uint256 released;
        uint256 startTime;
        uint256 cliffDuration;
        uint256 vestingDuration;
        bool revocable;
        bool revoked;
        string label;
    }

    /// @notice All vesting schedules, indexed by schedule ID
    mapping(uint256 => VestingSchedule) private _schedules;

    /// @notice Schedule IDs owned by each beneficiary
    mapping(address => uint256[]) private _beneficiarySchedules;

    /// @notice Schedule IDs created by each admin
    mapping(address => uint256[]) private _adminSchedules;

    /// @notice Which admin created each schedule
    mapping(uint256 => address) private _scheduleAdmin;

    /// @notice Total number of schedules created
    uint256 private _nextScheduleId;

    // ── Events ──

    event ScheduleCreated(
        uint256 indexed scheduleId,
        address indexed admin,
        address indexed beneficiary,
        uint256 totalAmount,
        uint256 startTime,
        uint256 cliffDuration,
        uint256 vestingDuration,
        bool revocable,
        string label
    );

    event TokensClaimed(
        uint256 indexed scheduleId,
        address indexed beneficiary,
        uint256 amount
    );

    event ScheduleRevoked(
        uint256 indexed scheduleId,
        address indexed admin,
        uint256 unvestedReturned
    );

    event ScheduleAccelerated(
        uint256 indexed scheduleId,
        uint256 oldVestingDuration,
        uint256 newVestingDuration
    );

    event LabelUpdated(
        uint256 indexed scheduleId,
        string newLabel
    );

    // ── Errors ──

    error ZeroAddress();
    error ZeroAmount();
    error ZeroDuration();
    error CliffExceedsDuration();
    error ScheduleNotFound();
    error NotBeneficiary();
    error NotAdmin();
    error InvalidStartTime();
    error NothingToClaim();
    error NotRevocable();
    error AlreadyRevoked();
    error InvalidDuration();
    error TransferFailed();

    // ── Constructor ──

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    // ── Admin Functions ──

    /// @notice Create a vesting schedule for a beneficiary
    /// @param beneficiary Address that will receive vested tokens
    /// @param cliffDuration Seconds before any tokens vest (0 for no cliff)
    /// @param vestingDuration Total vesting duration in seconds (must be > cliffDuration)
    /// @param revocable Whether the admin can revoke unvested tokens
    /// @param startTime When vesting begins (0 = now)
    /// @param label Human-readable label for this schedule
    /// @return scheduleId The ID of the created schedule
    function createSchedule(
        address beneficiary,
        uint256 cliffDuration,
        uint256 vestingDuration,
        bool revocable,
        uint256 startTime,
        string calldata label
    ) external payable onlyRole(ADMIN_ROLE) whenNotPaused returns (uint256 scheduleId) {
        if (beneficiary == address(0)) revert ZeroAddress();
        if (msg.value == 0) revert ZeroAmount();
        if (vestingDuration == 0) revert ZeroDuration();
        if (cliffDuration >= vestingDuration) revert CliffExceedsDuration();

        uint256 effectiveStart = startTime == 0 ? block.timestamp : startTime;
        if (effectiveStart < block.timestamp) revert InvalidStartTime();

        scheduleId = _nextScheduleId++;

        _schedules[scheduleId] = VestingSchedule({
            beneficiary: beneficiary,
            totalAmount: msg.value,
            released: 0,
            startTime: effectiveStart,
            cliffDuration: cliffDuration,
            vestingDuration: vestingDuration,
            revocable: revocable,
            revoked: false,
            label: label
        });

        _beneficiarySchedules[beneficiary].push(scheduleId);
        _adminSchedules[msg.sender].push(scheduleId);
        _scheduleAdmin[scheduleId] = msg.sender;

        emit ScheduleCreated(
            scheduleId,
            msg.sender,
            beneficiary,
            msg.value,
            effectiveStart,
            cliffDuration,
            vestingDuration,
            revocable,
            label
        );
    }

    /// @notice Revoke a revocable schedule, returning unvested tokens to the caller
    /// @param scheduleId The schedule to revoke
    function revoke(uint256 scheduleId) external onlyRole(ADMIN_ROLE) nonReentrant whenNotPaused {
        VestingSchedule storage schedule = _getSchedule(scheduleId);
        if (!schedule.revocable) revert NotRevocable();
        if (schedule.revoked) revert AlreadyRevoked();

        uint256 vested = _vestedAmount(schedule);
        uint256 unreleased = vested - schedule.released;
        uint256 unvested = schedule.totalAmount - vested;

        schedule.revoked = true;

        // Release any vested-but-unclaimed tokens to beneficiary
        if (unreleased > 0) {
            schedule.released += unreleased;
            (bool sent, ) = payable(schedule.beneficiary).call{value: unreleased}("");
            if (!sent) revert TransferFailed();
        }

        // Return unvested tokens to the original schedule creator
        if (unvested > 0) {
            address creator = _scheduleAdmin[scheduleId];
            (bool sent, ) = payable(creator).call{value: unvested}("");
            if (!sent) revert TransferFailed();
        }

        emit ScheduleRevoked(scheduleId, msg.sender, unvested);
    }

    /// @notice Accelerate vesting by reducing the remaining duration
    /// @param scheduleId The schedule to accelerate
    /// @param newVestingDuration New total vesting duration (must be less than current, greater than cliff)
    function accelerate(uint256 scheduleId, uint256 newVestingDuration) external onlyRole(ADMIN_ROLE) whenNotPaused {
        VestingSchedule storage schedule = _getSchedule(scheduleId);
        if (schedule.revoked) revert AlreadyRevoked();
        if (newVestingDuration >= schedule.vestingDuration) revert InvalidDuration();
        if (newVestingDuration <= schedule.cliffDuration) revert CliffExceedsDuration();

        uint256 oldDuration = schedule.vestingDuration;
        schedule.vestingDuration = newVestingDuration;

        emit ScheduleAccelerated(scheduleId, oldDuration, newVestingDuration);
    }

    /// @notice Update the label of a schedule (admin or beneficiary)
    /// @param scheduleId The schedule to update
    /// @param newLabel New label string
    function updateLabel(uint256 scheduleId, string calldata newLabel) external {
        VestingSchedule storage schedule = _getSchedule(scheduleId);
        if (
            schedule.beneficiary != msg.sender &&
            !hasRole(ADMIN_ROLE, msg.sender)
        ) revert NotBeneficiary();

        schedule.label = newLabel;
        emit LabelUpdated(scheduleId, newLabel);
    }

    /// @notice Pause the contract (emergency)
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    /// @notice Unpause the contract
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    // ── Beneficiary Functions ──

    /// @notice Claim all vested tokens for a schedule
    /// @param scheduleId The schedule to claim from
    function claim(uint256 scheduleId) external nonReentrant whenNotPaused {
        VestingSchedule storage schedule = _getSchedule(scheduleId);
        if (schedule.beneficiary != msg.sender) revert NotBeneficiary();

        uint256 claimable = _claimableAmount(schedule);
        if (claimable == 0) revert NothingToClaim();

        schedule.released += claimable;

        (bool sent, ) = payable(msg.sender).call{value: claimable}("");
        if (!sent) revert TransferFailed();

        emit TokensClaimed(scheduleId, msg.sender, claimable);
    }

    /// @notice Claim a specific amount from a schedule
    /// @param scheduleId The schedule to claim from
    /// @param amount Amount to claim (must be <= claimable)
    function claimAmount(uint256 scheduleId, uint256 amount) external nonReentrant whenNotPaused {
        VestingSchedule storage schedule = _getSchedule(scheduleId);
        if (schedule.beneficiary != msg.sender) revert NotBeneficiary();

        uint256 claimable = _claimableAmount(schedule);
        if (amount == 0 || amount > claimable) revert NothingToClaim();

        schedule.released += amount;

        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        if (!sent) revert TransferFailed();

        emit TokensClaimed(scheduleId, msg.sender, amount);
    }

    // ── View Functions ──

    /// @notice Get a schedule by ID
    function getSchedule(uint256 scheduleId) external view returns (VestingSchedule memory) {
        return _getSchedule(scheduleId);
    }

    /// @notice Get all schedule IDs for a beneficiary
    function getScheduleIds(address beneficiary) external view returns (uint256[] memory) {
        return _beneficiarySchedules[beneficiary];
    }

    /// @notice Get all schedule IDs created by an admin
    function getAdminScheduleIds(address admin) external view returns (uint256[] memory) {
        return _adminSchedules[admin];
    }

    /// @notice Get the admin who created a schedule
    function getScheduleAdmin(uint256 scheduleId) external view returns (address) {
        return _scheduleAdmin[scheduleId];
    }

    /// @notice Total number of schedules created
    function scheduleCount() external view returns (uint256) {
        return _nextScheduleId;
    }

    /// @notice Check if caller has admin role (for UI to show admin controls)
    function isAdmin(address account) external view returns (bool) {
        return hasRole(ADMIN_ROLE, account);
    }

    /// @notice Calculate the total vested amount for a schedule
    function vestedAmount(uint256 scheduleId) external view returns (uint256) {
        return _vestedAmount(_getSchedule(scheduleId));
    }

    /// @notice Calculate the currently claimable amount for a schedule
    function claimableAmount(uint256 scheduleId) external view returns (uint256) {
        return _claimableAmount(_getSchedule(scheduleId));
    }

    // ── Internal Functions ──

    function _getSchedule(uint256 scheduleId) internal view returns (VestingSchedule storage) {
        if (scheduleId >= _nextScheduleId) revert ScheduleNotFound();
        return _schedules[scheduleId];
    }

    function _vestedAmount(VestingSchedule storage schedule) internal view returns (uint256) {
        if (schedule.revoked) {
            return schedule.released;
        }

        uint256 elapsed = block.timestamp > schedule.startTime
            ? block.timestamp - schedule.startTime
            : 0;

        // Before cliff: nothing vested
        if (elapsed < schedule.cliffDuration) {
            return 0;
        }

        // After full duration: everything vested
        if (elapsed >= schedule.vestingDuration) {
            return schedule.totalAmount;
        }

        // Linear vesting after cliff
        // vested = totalAmount * (elapsed - cliffDuration) / (vestingDuration - cliffDuration)
        // But we include the cliff portion at the cliff point, so:
        // vested = totalAmount * elapsed / vestingDuration
        // This means at cliff, you get (cliffDuration/vestingDuration) of total instantly
        return (schedule.totalAmount * elapsed) / schedule.vestingDuration;
    }

    function _claimableAmount(VestingSchedule storage schedule) internal view returns (uint256) {
        return _vestedAmount(schedule) - schedule.released;
    }
}
