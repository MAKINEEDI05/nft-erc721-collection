// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract NftCollection is ERC721, ERC721Burnable, Pausable, Ownable {
    uint256 public immutable maxSupply;
    uint256 private _totalSupply;

    string private _baseTokenURI;

    error ZeroAddress();
    error MaxSupplyReached();
    error TokenAlreadyExists();

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 maxSupply_,
        string memory baseURI_
    )
        ERC721(name_, symbol_)
        Ownable(msg.sender)
    {
        require(maxSupply_ > 0, "Max supply must be > 0");
        maxSupply = maxSupply_;
        _baseTokenURI = baseURI_;
    }

    // ------------------------------------------------------
    // Supply
    // ------------------------------------------------------

    function totalSupply() public view returns (uint256) {
        return _totalSupply;
    }

    // ------------------------------------------------------
    // Admin Functions
    // ------------------------------------------------------

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function setBaseURI(string memory newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
    }

    // ------------------------------------------------------
    // Mint
    // ------------------------------------------------------

    function safeMint(address to, uint256 tokenId) external onlyOwner whenNotPaused {
        if (to == address(0)) revert ZeroAddress();
        if (_ownerOf(tokenId) != address(0)) revert TokenAlreadyExists();
        if (_totalSupply + 1 > maxSupply) revert MaxSupplyReached();

        _safeMint(to, tokenId);
    }

    // ------------------------------------------------------
    // Token URI
    // ------------------------------------------------------

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "URI query for nonexistent token");
        return super.tokenURI(tokenId);
    }

    // ------------------------------------------------------
    // Transfer / Burn / Supply Logic (OZ v5)
    // ------------------------------------------------------

    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        whenNotPaused
        returns (address)
    {
        address from = super._update(to, tokenId, auth);

        // Mint
        if (from == address(0) && to != address(0)) {
            _totalSupply++;
        }

        // Burn
        if (to == address(0) && from != address(0)) {
            _totalSupply--;
        }

        return from;
    }
}
