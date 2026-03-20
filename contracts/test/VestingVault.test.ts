import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { VestingVault } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("VestingVault", function () {
  let vault: VestingVault;
  let admin: SignerWithAddress;
  let beneficiary: SignerWithAddress;
  let other: SignerWithAddress;

  const ONE_ETHER = ethers.parseEther("1");
  const CLIFF = 60;
  const DURATION = 300;
  const START_NOW = 0; // 0 means use block.timestamp

  beforeEach(async function () {
    [admin, beneficiary, other] = await ethers.getSigners();
    const VestingVault = await ethers.getContractFactory("VestingVault");
    vault = await VestingVault.deploy();
  });

  describe("Deployment", function () {
    it("should set deployer as admin", async function () {
      const ADMIN_ROLE = await vault.ADMIN_ROLE();
      expect(await vault.hasRole(ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("should start with zero schedules", async function () {
      expect(await vault.scheduleCount()).to.equal(0);
    });
  });

  describe("Create Schedule", function () {
    it("should create a schedule with cliff", async function () {
      await vault.createSchedule(
        beneficiary.address, CLIFF, DURATION, true, START_NOW, "W3F Milestone 1",
        { value: ONE_ETHER }
      );

      expect(await vault.scheduleCount()).to.equal(1);
      const schedule = await vault.getSchedule(0);
      expect(schedule.beneficiary).to.equal(beneficiary.address);
      expect(schedule.totalAmount).to.equal(ONE_ETHER);
      expect(schedule.cliffDuration).to.equal(CLIFF);
      expect(schedule.vestingDuration).to.equal(DURATION);
      expect(schedule.revocable).to.be.true;
      expect(schedule.revoked).to.be.false;
      expect(schedule.label).to.equal("W3F Milestone 1");
    });

    it("should track beneficiary schedule IDs", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "S1", { value: ONE_ETHER });
      await vault.createSchedule(beneficiary.address, 0, DURATION, false, START_NOW, "S2", { value: ONE_ETHER });
      const ids = await vault.getScheduleIds(beneficiary.address);
      expect(ids.length).to.equal(2);
    });

    it("should support custom start time", async function () {
      const futureStart = (await time.latest()) + 3600; // 1 hour from now
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, futureStart, "Future", { value: ONE_ETHER });
      const schedule = await vault.getSchedule(0);
      expect(schedule.startTime).to.equal(futureStart);
      // Nothing vested yet since start is in the future
      expect(await vault.vestedAmount(0)).to.equal(0);
    });

    it("should reject past start time", async function () {
      const pastStart = (await time.latest()) - 100;
      await expect(
        vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, pastStart, "x", { value: ONE_ETHER })
      ).to.be.revertedWithCustomError(vault, "InvalidStartTime");
    });

    it("should reject zero address", async function () {
      await expect(
        vault.createSchedule(ethers.ZeroAddress, CLIFF, DURATION, true, START_NOW, "x", { value: ONE_ETHER })
      ).to.be.revertedWithCustomError(vault, "ZeroAddress");
    });

    it("should reject zero value", async function () {
      await expect(
        vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "x", { value: 0 })
      ).to.be.revertedWithCustomError(vault, "ZeroAmount");
    });

    it("should reject cliff >= duration", async function () {
      await expect(
        vault.createSchedule(beneficiary.address, DURATION, DURATION, true, START_NOW, "x", { value: ONE_ETHER })
      ).to.be.revertedWithCustomError(vault, "CliffExceedsDuration");
    });

    it("should reject non-admin caller", async function () {
      await expect(
        vault.connect(other).createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "x", { value: ONE_ETHER })
      ).to.be.reverted;
    });
  });

  describe("Vesting Math", function () {
    beforeEach(async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Test", { value: ONE_ETHER });
    });

    it("should return 0 vested before cliff", async function () {
      expect(await vault.vestedAmount(0)).to.equal(0);
    });

    it("should vest linearly after cliff", async function () {
      await time.increase(120);
      const vested = await vault.vestedAmount(0);
      expect(vested).to.be.gt(ethers.parseEther("0.35"));
      expect(vested).to.be.lt(ethers.parseEther("0.45"));
    });

    it("should vest 100% after full duration", async function () {
      await time.increase(DURATION + 1);
      expect(await vault.vestedAmount(0)).to.equal(ONE_ETHER);
    });

    it("should calculate claimable correctly", async function () {
      await time.increase(150);
      const claimable = await vault.claimableAmount(0);
      expect(claimable).to.be.gt(0);
      expect(claimable).to.equal(await vault.vestedAmount(0));
    });
  });

  describe("Claim", function () {
    beforeEach(async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Test", { value: ONE_ETHER });
    });

    it("should allow beneficiary to claim vested tokens", async function () {
      await time.increase(150);
      const balBefore = await ethers.provider.getBalance(beneficiary.address);
      const tx = await vault.connect(beneficiary).claim(0);
      const receipt = await tx.wait();
      const gasCost = receipt!.gasUsed * receipt!.gasPrice;
      const balAfter = await ethers.provider.getBalance(beneficiary.address);
      expect(balAfter + gasCost).to.be.gt(balBefore);
    });

    it("should allow partial claim by amount", async function () {
      await time.increase(DURATION + 1);
      const claimAmount = ethers.parseEther("0.5");
      await vault.connect(beneficiary).claimAmount(0, claimAmount);
      const schedule = await vault.getSchedule(0);
      expect(schedule.released).to.equal(claimAmount);
      const remaining = await vault.claimableAmount(0);
      expect(remaining).to.equal(ethers.parseEther("0.5"));
    });

    it("should reject claim from non-beneficiary", async function () {
      await time.increase(150);
      await expect(vault.connect(other).claim(0)).to.be.revertedWithCustomError(vault, "NotBeneficiary");
    });

    it("should reject claim when nothing vested", async function () {
      await expect(vault.connect(beneficiary).claim(0)).to.be.revertedWithCustomError(vault, "NothingToClaim");
    });
  });

  describe("Revoke", function () {
    it("should allow any admin to revoke, but refund goes to creator", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Revocable", { value: ONE_ETHER });
      await time.increase(150);
      // Grant admin role to 'other'
      const ADMIN_ROLE = await vault.ADMIN_ROLE();
      await vault.grantRole(ADMIN_ROLE, other.address);
      // Track creator (admin) balance
      const creatorBalBefore = await ethers.provider.getBalance(admin.address);
      // Other (not original creator) can revoke
      await vault.connect(other).revoke(0);
      const creatorBalAfter = await ethers.provider.getBalance(admin.address);
      const schedule = await vault.getSchedule(0);
      expect(schedule.revoked).to.be.true;
      // Unvested tokens should go to original creator, not caller
      expect(creatorBalAfter).to.be.gt(creatorBalBefore);
    });

    it("should return unvested to caller on revoke", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Revocable", { value: ONE_ETHER });
      await time.increase(150);
      const adminBalBefore = await ethers.provider.getBalance(admin.address);
      const tx = await vault.revoke(0);
      const receipt = await tx.wait();
      const gasCost = receipt!.gasUsed * receipt!.gasPrice;
      const adminBalAfter = await ethers.provider.getBalance(admin.address);
      expect(adminBalAfter + gasCost).to.be.gt(adminBalBefore);
    });

    it("should send vested-but-unclaimed to beneficiary on revoke", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Revocable", { value: ONE_ETHER });
      await time.increase(150);
      const benBalBefore = await ethers.provider.getBalance(beneficiary.address);
      await vault.revoke(0);
      const benBalAfter = await ethers.provider.getBalance(beneficiary.address);
      expect(benBalAfter).to.be.gt(benBalBefore);
    });

    it("should reject revoking non-revocable schedule", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, false, START_NOW, "Non-revocable", { value: ONE_ETHER });
      await expect(vault.revoke(0)).to.be.revertedWithCustomError(vault, "NotRevocable");
    });

    it("should reject revoking already revoked schedule", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Revocable", { value: ONE_ETHER });
      await vault.revoke(0);
      await expect(vault.revoke(0)).to.be.revertedWithCustomError(vault, "AlreadyRevoked");
    });

    it("should reject revoke from non-admin", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Revocable", { value: ONE_ETHER });
      await expect(vault.connect(other).revoke(0)).to.be.reverted;
    });
  });

  describe("Accelerate", function () {
    it("should reduce vesting duration", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Test", { value: ONE_ETHER });
      await vault.accelerate(0, 120);
      const schedule = await vault.getSchedule(0);
      expect(schedule.vestingDuration).to.equal(120);
    });

    it("should allow any admin to accelerate", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Test", { value: ONE_ETHER });
      const ADMIN_ROLE = await vault.ADMIN_ROLE();
      await vault.grantRole(ADMIN_ROLE, other.address);
      await vault.connect(other).accelerate(0, 120);
      const schedule = await vault.getSchedule(0);
      expect(schedule.vestingDuration).to.equal(120);
    });

    it("should reject if new duration >= current", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Test", { value: ONE_ETHER });
      await expect(vault.accelerate(0, DURATION)).to.be.revertedWithCustomError(vault, "InvalidDuration");
    });

    it("should reject if new duration <= cliff", async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Test", { value: ONE_ETHER });
      await expect(vault.accelerate(0, CLIFF)).to.be.revertedWithCustomError(vault, "CliffExceedsDuration");
    });
  });

  describe("Labels", function () {
    beforeEach(async function () {
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "Original", { value: ONE_ETHER });
    });

    it("should allow beneficiary to update label", async function () {
      await vault.connect(beneficiary).updateLabel(0, "My Vesting");
      const schedule = await vault.getSchedule(0);
      expect(schedule.label).to.equal("My Vesting");
    });

    it("should allow any admin to update label", async function () {
      const ADMIN_ROLE = await vault.ADMIN_ROLE();
      await vault.grantRole(ADMIN_ROLE, other.address);
      await vault.connect(other).updateLabel(0, "Admin Updated");
      const schedule = await vault.getSchedule(0);
      expect(schedule.label).to.equal("Admin Updated");
    });

    it("should reject label update from non-admin non-beneficiary", async function () {
      await expect(vault.connect(other).updateLabel(0, "Hacked")).to.be.revertedWithCustomError(vault, "NotBeneficiary");
    });
  });

  describe("Pause", function () {
    it("should block createSchedule when paused", async function () {
      await vault.pause();
      await expect(
        vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "x", { value: ONE_ETHER })
      ).to.be.reverted;
    });

    it("should block claim when paused", async function () {
      await vault.createSchedule(beneficiary.address, 0, DURATION, true, START_NOW, "x", { value: ONE_ETHER });
      await time.increase(150);
      await vault.pause();
      await expect(vault.connect(beneficiary).claim(0)).to.be.reverted;
    });

    it("should resume after unpause", async function () {
      await vault.pause();
      await vault.unpause();
      await vault.createSchedule(beneficiary.address, CLIFF, DURATION, true, START_NOW, "x", { value: ONE_ETHER });
      expect(await vault.scheduleCount()).to.equal(1);
    });
  });

  describe("No Cliff Schedule", function () {
    it("should vest from block 0 when cliff is 0", async function () {
      await vault.createSchedule(beneficiary.address, 0, DURATION, false, START_NOW, "No Cliff", { value: ONE_ETHER });
      await time.increase(30);
      const vested = await vault.vestedAmount(0);
      expect(vested).to.be.gt(0);
    });
  });
});
