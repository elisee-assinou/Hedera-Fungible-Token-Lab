
import dotenv from "dotenv";
import {
    Client,
    PrivateKey,
    AccountCreateTransaction,
    Hbar, TokenCreateTransaction, TokenType, TokenSupplyType, PrivateKey as privateKey, TokenAssociateTransaction,
    TransferTransaction
} from "@hashgraph/sdk";
dotenv.config();

async function createAccountDemo() {
    // Load your operator credentials
    const operatorId = process.env.OPERATOR_ID;
    const operatorKey = process.env.OPERATOR_KEY;

// Initialize your testnet client and set the operator
    const client = Client.forTestnet()
        .setOperator(operatorId, operatorKey);


    // generates a new ECDSA key pair in memory
    const newPrivateKey = PrivateKey.generateECDSA();
    const newPublicKey = newPrivateKey.publicKey;

    // Build & execute the account creation transaction
    const transaction = new AccountCreateTransaction()
        .setECDSAKeyWithAlias(newPublicKey)  // set the account key
        .setInitialBalance(new Hbar(20));    // fund with 20 HBAR

    const txResponse = await transaction.execute(client);
    const receipt = await txResponse.getReceipt(client);
    const newAccountId = receipt.accountId;

    console.log(`\nHedera Account created: ${newAccountId}`);
    console.log(`EVM Address: 0x${newPublicKey.toEvmAddress()}`);

    const supplyKey = privateKey.generateECDSA();

    // CREATE FUNGIBLE TOKEN (STABLECOIN)
    let tokenCreateTx = new TokenCreateTransaction()
        .setTokenName("USD Bar")
        .setTokenSymbol("USDB")
        .setTokenType(TokenType.FungibleCommon)
        .setDecimals(2)
        .setInitialSupply(10000)
        .setTreasuryAccountId(operatorId)
        .setSupplyType(TokenSupplyType.Infinite)
        .setSupplyKey(supplyKey)
        .freezeWith(client);

//SIGN WITH TREASURY KEY
    const tokenCreateSign = await tokenCreateTx.sign(PrivateKey.fromStringDer(operatorKey));

//SUBMIT THE TRANSACTION
    const tokenCreateSubmit = await tokenCreateSign.execute(client);

//GET THE TRANSACTION RECEIPT
    const tokenId = (await tokenCreateSubmit.getReceipt(client)).tokenId;

//LOG THE TOKEN ID TO THE CONSOLE
    console.log(`\nCreated fungible token with token ID ${tokenId}\n`);

    //ASSOCIATE TRANSACTION

    const txAsssociate =new TokenAssociateTransaction()
        .setAccountId(newAccountId)
        .setTokenIds([tokenId])
        .freezeWith(client);
    const signTx = await txAsssociate.sign(newPrivateKey)
    const txAssociateResponse = await signTx.execute(client);
    const txAssociateReceipt = await txResponse.getReceipt(client);
    const txAssociateStatus = txAssociateReceipt.status;

    // let us console log the associate transaction status
    console.log(`\nAssociate transaction was  ${txAssociateStatus}\n`);
    const transferTx = await new TransferTransaction()
        .addTokenTransfer(tokenId,operatorId, -10)
        .addTokenTransfer(tokenId,newAccountId,10)
        .freezeWith(client);

    const signTransferTx = await transferTx.sign(PrivateKey.fromStringDer(operatorKey));
    const transferTxResponse = await signTransferTx.execute(client);
    const transferTxReceipt = await transferTxResponse.getReceipt(client);
    const transferTxStatus = transferTxReceipt.status;
    console.log(`\n The TransferTxStatus: ${transferTxStatus}\n`);





    client.close();

}
createAccountDemo().catch(console.error);