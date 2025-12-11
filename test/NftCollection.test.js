const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NftCollection - Full Test Suite", function () {
  let Nft, nft;
  let owner, alice, bob;

  const NAME = "MyNFT";
  const SYMBOL = "MNFT";
  const MAX_SUPPLY = 5;
  const BASE_URI = "https://example.com/metadata/";

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();

    Nft = await ethers.getContractFactory("NftCollection");
    nft = await Nft.deploy(NAME, SYMBOL, MAX_SUPPLY, BASE_URI);
    await nft.deployed();
  });

  // ------------------------------------------------------------
  // Deployment tests
  // ------------------------------------------------------------

  it("should deploy with correct configuration", async function () {
    expect(await nft.name()).to.equal(NAME);
    expect(await nft.symbol()).to.equal(SYMBOL);
    expect((await nft.maxSupply()).toNumber()).to.equal(MAX_SUPPLY);
    expect((await nft.totalSupply()).toNumber()).to.equal(0);
  });

  // ------------------------------------------------------------
  // Basic mint test
  // ------------------------------------------------------------

  it("owner should be able to mint a token", async function () {
    await expect(nft.safeMint(alice.address, 1))
      .to.emit(nft, "Transfer")
      .withArgs(ethers.constants.AddressZero, alice.address, 1);

    expect(await nft.ownerOf(1)).to.equal(alice.address);
    expect(await nft.balanceOf(alice.address)).to.equal(1);
    expect((await nft.totalSupply()).toNumber()).to.equal(1);
  });

  // ------------------------------------------------------------
  // Minting Edge Cases
  // ------------------------------------------------------------

  it("should revert when minting to the zero address", async function () {
    await expect(
      nft.safeMint(ethers.constants.AddressZero, 10)
    ).to.be.reverted;
  });

  it("should revert on double mint of the same tokenId", async function () {
    await nft.safeMint(alice.address, 2);
    await expect(nft.safeMint(alice.address, 2)).to.be.reverted;
  });

  it("should revert when max supply is exceeded", async function () {
    for (let i = 1; i <= MAX_SUPPLY; i++) {
      await nft.safeMint(alice.address, i);
    }

    await expect(
      nft.safeMint(alice.address, MAX_SUPPLY + 1)
    ).to.be.reverted;
  });

  it("should not allow minting when paused", async function () {
    await nft.pause();
    await expect(
      nft.safeMint(alice.address, 7)
    ).to.be.revertedWith("EnforcedPause");
  });

  // ------------------------------------------------------------
  // Transfer Tests
  // ------------------------------------------------------------

  it("should allow the owner to transfer a token", async function () {
    await nft.safeMint(alice.address, 50);

    await expect(
      nft.connect(alice).transferFrom(alice.address, bob.address, 50)
    )
      .to.emit(nft, "Transfer")
      .withArgs(alice.address, bob.address, 50);

    expect(await nft.ownerOf(50)).to.equal(bob.address);
  });

  it("should prevent unauthorized transfer", async function () {
    await nft.safeMint(alice.address, 60);

    await expect(
      nft.transferFrom(alice.address, bob.address, 60)
    ).to.be.reverted;
  });

  // ------------------------------------------------------------
  // Approval Tests
  // ------------------------------------------------------------

  it("should allow approved address to transfer token", async function () {
    await nft.safeMint(alice.address, 70);

    await nft.connect(alice).approve(bob.address, 70);

    await expect(
      nft.connect(bob).transferFrom(alice.address, bob.address, 70)
    )
      .to.emit(nft, "Transfer")
      .withArgs(alice.address, bob.address, 70);
  });

  it("should allow operator to transfer tokens using setApprovalForAll", async function () {
    await nft.safeMint(alice.address, 80);
    await nft.safeMint(alice.address, 81);

    await nft.connect(alice).setApprovalForAll(bob.address, true);

    await expect(
      nft.connect(bob).transferFrom(alice.address, bob.address, 80)
    ).to.emit(nft, "Transfer");

    await expect(
      nft.connect(bob).transferFrom(alice.address, bob.address, 81)
    ).to.emit(nft, "Transfer");
  });

  it("should emit Approval event when approving a token", async function () {
    await nft.safeMint(alice.address, 90);

    await expect(
      nft.connect(alice).approve(bob.address, 90)
    )
      .to.emit(nft, "Approval")
      .withArgs(alice.address, bob.address, 90);
  });

  it("should emit ApprovalForAll event when setting operator approval", async function () {
    await expect(
      nft.setApprovalForAll(alice.address, true)
    )
      .to.emit(nft, "ApprovalForAll")
      .withArgs(owner.address, alice.address, true);
  });
  // ------------------------------------------------------------
  // Metadata Tests (tokenURI)
  // ------------------------------------------------------------

  it("should return correct tokenURI for existing token", async function () {
    await nft.safeMint(alice.address, 200);

    const uri = await nft.tokenURI(200);
    expect(uri).to.equal(`${BASE_URI}200`);
  });

  it("should revert when requesting tokenURI for nonexistent token", async function () {
    await expect(nft.tokenURI(999)).to.be.reverted;
  });

  it("should update tokenURI when baseURI is changed", async function () {
    await nft.safeMint(alice.address, 300);

    let uri = await nft.tokenURI(300);
    expect(uri).to.equal(`${BASE_URI}300`);

    // owner updates base URI
    const newBase = "https://newbase.com/meta/";
    await nft.setBaseURI(newBase);

    uri = await nft.tokenURI(300);
    expect(uri).to.equal(`${newBase}300`);
  });
  // ------------------------------------------------------------
  // Gas Usage Test
  // ------------------------------------------------------------

  it("should keep mint + transfer gas usage under expected limit", async function () {
    // Measure mint gas
    const mintTx = await nft.safeMint(alice.address, 999);
    const mintReceipt = await mintTx.wait();
    const mintGas = mintReceipt.gasUsed.toNumber();

    // Measure transfer gas
    const transferTx = await nft
      .connect(alice)
      .transferFrom(alice.address, owner.address, 999);

    const transferReceipt = await transferTx.wait();
    const transferGas = transferReceipt.gasUsed.toNumber();

    // Combined gas usage
    const totalGas = mintGas + transferGas;

    console.log("Mint gas used:", mintGas);
    console.log("Transfer gas used:", transferGas);
    console.log("Total gas used:", totalGas);

    // Assert reasonable gas constraints (adjustable based on implementation)
    expect(totalGas).to.be.lessThan(200000);
  });
});
